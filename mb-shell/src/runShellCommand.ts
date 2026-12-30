import { mbfs, modTypes } from "mb-fs2";
import { parseError, parsePath } from "./lib";
import { SetStateAction } from "jotai";
import { useShell } from "./hook";
import { mbsh } from "./store";
import { functionMap } from "./interpreterFunctionMap";
import { runJsScripts } from "./runJsScripts";
import { requestSudo, isSudoAuthenticated } from "./sudo";
const findFile=(d:mbfs.Directory,fileName:string):mbfs.File|undefined=>{
  const[name,type]=fileName.split(".");
  return Object.values(d.data).find(x=>!x.metadata.typeof.directory&&x.name===name&&(!type||(x as mbfs.File).type===type)) as mbfs.File|undefined;
};
const notFound=(cmd:string)=>({
  name:"CommandNotFoundError",
  message:`${cmd} : the term '${cmd}' is not recognized as the name of a cmdlet, function, script file, or operable program. Check the spelling of the name, or if a path was included, verify that the path is correct and try again.`,
});
export const runShellCommand=async(
  command:mbsh.ShellCommand,
  scope:mbfs.Directory,
  mods:modTypes,
  logs:logs.LogType[],
  setLogs:(update:SetStateAction<logs.LogType[]>)=>void,
  dirTree:string[],
  interpreter:ReturnType<typeof useShell>[2],
  vars:mbsh.ShellVariable[],
  setVars:(update:SetStateAction<mbsh.ShellVariable[]>)=>void,
  keyboardInputBuffer:{getValue:()=>string[]},
  signal:AbortSignal,
  wm:mbsh.wm,
  stdin?:string,
  onPipe?:(text:string)=>void,
  allowPrompt:boolean=true,
):Promise<boolean>=>{
  const abortError={name:"AbortError",message:"interrupted"};
  if(signal.aborted)throw abortError;
  const parsedCommand:string[]=(command.subcommand.trim().match(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\S+/g)||[]).map(s=>/^[\"']/.test(s)?s.slice(1,-1).replace(/\\([\"'])/g,"$1"):s);
  const iOfRedirOp:number=parsedCommand.indexOf(">");
  let args:string[]=iOfRedirOp>0?parsedCommand.slice(0,iOfRedirOp):parsedCommand;
  let sudo:boolean=false;
  if(args[0]==="sudo"){
    args=args.slice(1);
    const ok=await requestSudo({mods,setLogs: (u:any)=>setLogs(u),keyboardInputBuffer,signal});
    if(!ok)throw {name:"AuthenticationError",message:"sudo: authentication failure"};
    sudo=true;
  }
  let outputPath:string|undefined;
  const captured:string[]=[];
  let mirror:logs.LogType[]=logs;
  let line:string="";
  const setLogsWithLogger=(update:SetStateAction<logs.LogType[]>):void=>{
    const next=typeof update==="function"?update(mirror):update;
    for(const entry of next.slice(mirror.length)){
      if(entry.t==="nl"){captured.push(line);line="";}
      else if("m" in entry)line+=entry.m??"";
    };
    mirror=next;
    if(!onPipe)setLogs(update);
  };
  let onAbort:((()=>void))|undefined;
  const cleanup=()=>{if(onAbort)signal.removeEventListener("abort",onAbort);};
  try{
    if(signal.aborted)throw abortError;
    onAbort=()=>{throw abortError;};
    signal.addEventListener("abort",onAbort,{once:true});
    if(!args[0])return true;
    if(iOfRedirOp===0)throw {
      name:"InvalidRedirectOperatorUsage",
      message:"blank commands cannot be passed to redirect operators",
    };
    if(iOfRedirOp>0){
      outputPath=parsedCommand[iOfRedirOp+1];
      if(!outputPath)throw {
        name:"InvalidRedirectOperatorUsage",
        message:"redirect operator cannot point to nothing",
      };
    }
    console.log(args[0],args[0][0],args[0][0]==="$");
    const fn=Object.hasOwn(functionMap,args[0])?functionMap[args[0]]:undefined;
    if(!fn){
      if(args[0][0]==="$"){
        if(vars.map(x=>x.name).includes(args[0].slice(1))){
          setLogsWithLogger(x=>[...x,
            {t:"l",m:vars.filter(x=>x.name==args[0].slice(1))[0].value},
          ]);
          return true;
        }else{
          throw {
            name:"VariableNotFoundError",
            message:`Variable ${args[0].slice(1)} is not defined. Check ~/.mbshrc to see if it is defined`
          };
        }
      }
      if(args.join(" ").match(/^[^=\s]+=.+$/)){
        const eq:number=args[0].indexOf("=");
        const name:string=args[0].slice(0,eq);
        const raw:string=[args[0].slice(eq+1),...args.slice(1)].join(" ");
        const subs:RegExpMatchArray[]=[...raw.matchAll(/\$\(([^)]+)\)/g)];
        const outs:string[]=await Promise.all(subs.map(m=>{
          const out:string[]=[];
          let cur:string="";
          let seen:logs.LogType[]=logs;
          return runShellCommand({
            commandOfOrigin:command.commandOfOrigin,
            subcommand:m[1],
            invoker:"substitution",
          },scope,mods,logs,u=>{
            const next=typeof u==="function"?u(seen):u;
            for(const e of next.slice(seen.length)){
              if(e.t==="nl"){out.push(cur);cur="";}
              else if("m" in e)cur+=e.m??"";
            }
            seen=next;
          },dirTree,interpreter,vars,setVars,keyboardInputBuffer,signal,wm).then(()=>{
            out.push(cur);
            return out.join("\n").trimEnd();
          });
        }));
        let i:number=0;
        const value:string=raw.replace(/\$\(([^)]+)\)/g,()=>outs[i++]);
        setVars(x=>[...x.filter(v=>v.name!==name),{name,value}]);
        return true;
      }
      const cwdNames=mods.getNamesFromUuids(dirTree);
      const lookup=(pathNames:string[],fileName:string):mbfs.File|undefined=>{
        try{return findFile(mods.getDirectoryContents(mods.getUuidsFromDirectoryNames(pathNames)),fileName);}
        catch{return undefined;}
      };
      const run=(f:mbfs.File):Promise<unknown>|undefined=>{
        if(["bat","sh"].includes(f.type))return interpreter(String(f.data),false);
        if(f.type==="js")return runJsScripts(String(f.data),scope,mods,logs,setLogs,dirTree,vars,setVars,keyboardInputBuffer,signal,wm,sudo,args);
        return undefined;
      };
      const handlerDir=[".config","systemb","fileHandlers"];
      const getHandlerScheme=(ext:string):string|undefined=>{
        try{
          const uuids=mods.getUuidsFromDirectoryNames(handlerDir);
          const dir=mods.getDirectoryContents(uuids);
          const found=Object.values(dir.data).find(x=>{
            if(x.metadata.typeof.directory)return false;
            const f=x as mbfs.File;
            const label=`${f.name}${f.type?`.${f.type}`:""}`;
            return label===`${ext}.handler`
              ||(f.name===ext&&f.type==="handler")
              ||(f.name===`${ext}.handler`);
          });
          if(!found)return undefined;
          return String((found as mbfs.File).data).trim()||undefined;
        }catch{return undefined;}
      };
      const filenameToken=(s:string):string=>s.includes(" ")?`"${s}"`:s;
      const runHandler=(scheme:string,invoked:string):void=>{
        const cmd=scheme.replace(/\$\{filename\}|\$filename/g,filenameToken(invoked));
        interpreter(cmd,false).then(()=>{}).catch(()=>{});
      };
      const binFile=lookup(["bin"],args[0]);
      if(binFile){
        if(binFile.metadata.typeof.executable){
          console.log(`found pointer for command ${binFile.name} in "/bin"`);
          const p=run(binFile);
          if(p)await p;
          return true;
        }
        const scheme=getHandlerScheme(binFile.type);
        if(scheme){
          console.log(`found handler for ${binFile.name} in "/.config/systemb/fileHandlers"`);
          runHandler(scheme,args[0]);
          return true;
        }
      }
      let parsedPath:string[];
      try{parsedPath=parsePath(args[0],cwdNames);}
      catch{
        const ext=args[0].split(".").pop()||"";
        const scheme=getHandlerScheme(ext);
        if(scheme){runHandler(scheme,args[0]);return true;}
        throw notFound(args[0]);
      }
      const pathOfInput=parsedPath.slice(0,-1);
      const target=lookup(pathOfInput,parsedPath.slice(-1)[0]);
      if(target&&!target.metadata.typeof.directory){
        const f=target as mbfs.File;
        if(f.metadata.typeof.executable){
          console.log(`found pointer for command ${f.name} in ${pathOfInput.join("/")}`);
          const p=run(f);
          if(p)await p;
          return true;
        }
        const scheme=getHandlerScheme(f.type);
        if(scheme){
          console.log(`found handler for ${f.name} in "/.config/systemb/fileHandlers"`);
          runHandler(scheme,args[0]);
          return true;
        }
      }
      const lastSeg=parsedPath.slice(-1)[0]||args[0];
      const ext=lastSeg.split(".").pop()||"";
      const scheme=getHandlerScheme(ext);
      if(scheme){runHandler(scheme,args[0]);return true;}
      throw notFound(args[0]);
    }
    await Promise.race([
      new Promise<boolean>((resolve,reject)=>{
        try{
          fn(
            command.subcommand,
            scope,
            mods,
            setLogsWithLogger,
            [resolve,reject],
            dirTree,
            sudo,
            vars,
            setVars,
            keyboardInputBuffer,
            signal,
            stdin,
            wm,
            ...args.slice(1),
          );
        }catch(e){reject(e);}
      }),
      new Promise<never>((_,rej)=>{
        if(signal.aborted)return rej(abortError);
        signal.addEventListener("abort",()=>rej(abortError),{once:true});
      }),
    ]);
    if(onPipe){
      if(line)captured.push(line);
      line="";
      onPipe(captured.join("\n"));
    }
    if(!outputPath)return true;
    if(line)captured.push(line);
    const cwdNames=mods.getNamesFromUuids(dirTree);
    const path=parsePath(outputPath,cwdNames);
    const newFilePath=mods.getUuidsFromDirectoryNames(path.slice(0,-1));
    const parentDir=mods.getDirectoryContents(newFilePath);
    const now=new Date();
    const name=path.slice(-1)[0].split(".")[0];
    const type=path.slice(-1)[0].split(".")[1]||"";
    const existing=Object.entries(mods.getDirectoryContents(newFilePath).data).find(([,x])=>!x.metadata.typeof.directory&&x.name===name&&(x as mbfs.File).type===type);
    if((parentDir.metadata.typeof.system||!parentDir.metadata.access.write.users)&&!sudo&&!isSudoAuthenticated()){
      throw {name:"OperationRequiresRootError",message:"Operation requires root"};
    }
    if(existing){
      const em=(existing[1] as mbfs.File).metadata;
      if((em.typeof.system||!em.access.write.users)&&!sudo&&!isSudoAuthenticated()){
        throw {name:"OperationRequiresRootError",message:"Operation requires root"};
      }
    }
    if(existing)mods.modifyFilesystemObjectAttributes(newFilePath,existing[0],{
      data:captured.join("\n"),
      metadata:{...existing[1].metadata,date:{...existing[1].metadata.date,modified:now,},},
    });
    else mods.createFile(newFilePath,{
      name,type,
      data:captured.join("\n"),
      metadata:{
        access:{
          read:{administrators:true,users:true,guests:false,},
          write:{administrators:true,users:false,guests:false,},
        },
        date:{created:now,modified:now,accessed:now,},
        originalCreator:"administrator",
        typeof:{system:false,directory:false,executable:false,},
      },
    });
    return true;
  }catch(e){
    if(signal.aborted)return false;
    const err=e as {name:string;message?:string;reason?:string};
    if(allowPrompt&&err?.name==="OperationRequiresRootError"){
      const ok=await requestSudo({mods,setLogs,keyboardInputBuffer,signal});
      if(ok){
        return await runShellCommand(command,scope,mods,logs,setLogs,dirTree,interpreter,vars,setVars,keyboardInputBuffer,signal,wm,stdin,onPipe,false);
      }
    }
    setLogs(x=>[...x,{t:"nl"},...parseError(command.commandOfOrigin,err.name,err.message??err.reason??"",)]);
    return false;
  }finally{
    cleanup();
  }
};