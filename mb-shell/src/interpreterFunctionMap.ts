import { mbfs, metadata, modTypes } from "mb-fs2";
import { clamp, getMinLength, lslFormatDateTime, parsePath } from "./lib";
import { SetStateAction } from "jotai/vanilla";
import { parseLog } from "./logs";
import { InvalidArgumentsError, OperationRequiresRecursiveFlagError, OperationRequiresRootError } from "./exceptions";
import { mbsh } from "./store";
//@ts-expect-error
import { libcurl } from "libcurl.js/bundled";
let curlReady:Promise<void>|undefined;
const getCurl=()=>curlReady??=(async()=>{
  await libcurl.load_wasm();
  libcurl.set_websocket("wss://wisp.mercurywork.shop/");
})();
const splitName=(n:string):[string,string]=>{
  const i=n.lastIndexOf(".");
  return i>0?[n.slice(0,i),n.slice(i+1)]:[n,""];
};
const matchesName=(x:mbfs.File|mbfs.Directory,full:string):boolean=>{
  if(x.metadata.typeof.directory)return x.name===full;
  const f=x as mbfs.File;
  if(f.type?`${f.name}.${f.type}`===full:f.name===full)return true;
  const[n,t]=splitName(full);
  return f.name===n&&(!t||f.type===t);
};
const findEntry=(mods:modTypes,path:string[])=>{
  const full=path.at(-1);
  if(!full)return undefined;
  const parentUuids=mods.getUuidsFromDirectoryNames(path.slice(0,-1));
  const found=Object.entries(mods.getDirectoryContents(parentUuids).data).find(([,x])=>matchesName(x,full));
  return found&&{parentUuids,uuid:found[0],entry:found[1]};
};
type shellFunction=(
  command:string,
  scope:mbfs.Directory,
  mods:modTypes,
  setLogs:((update:SetStateAction<logs.LogType[]>)=>void),
  promise:[(value:boolean|PromiseLike<boolean>)=>void,(reason?:any)=>void],
  dirTree:string[],
  sudo:boolean,
  vars:mbsh.ShellVariable[],
  setVars:(update:SetStateAction<mbsh.ShellVariable[]>)=>void,
  keyboardInputBuffer:{getValue:()=>string[]},
  signal:AbortSignal,
  stdin:string|undefined,
  wm:mbsh.wm,
  ...args:string[]
)=>void;
export const functionMapBase:{[key:string]:shellFunction|void;}={
  cd:(command,_scope,mods,setLogs,promise,dirTree:string[],sudo,vars,setVars,keyboardInputBuffer,signal,stdin,wm,inputPath:string):void=>{
    //f=arrOfFileNames (shortened cuz my keyboard is ass)
    let parsed:string[];
    let f:string[]=parsePath(inputPath,mods.getNamesFromUuids(dirTree));
    console.log(f)
    mods.enterDirectoryFromPath(mods.getUuidsFromDirectoryNames(f));
    setLogs(x=>[...x.slice(0,-2),
      {t:"l",m:`/${f.join("/")} > ${command}`},{t:"nl"},
    ]);
    promise[0](true);
  },
  wait:(command,scope,mods,setLogs,promise,dirTree,sudo,vars,setVars,keyboardInputBuffer,signal,stdin,wm,time)=>{
    const t=setTimeout(()=>promise[0](true),parseInt(time));
    signal.addEventListener("abort",()=>clearTimeout(t),{once:true});
  },
  cp:(command,scope,mods,setLogs,promise,dirTree,sudo,shellVars,setVars,keyboardInputBuffer,signal,stdin,wm,...args)=>{
    const filePath:string[]=args.filter(x=>!x.startsWith("-"));
    if(filePath.length<2)return promise[1]({
      name:"InvalidArgumentsError",
      message:"not enough arguments passed",
    });
    const flags=new Set(args.filter(x=>x.startsWith("-")).flatMap(x=>x.startsWith("--")?[x.slice(2)]:x.slice(1).split("")));
    const recursive=flags.has("r")||flags.has("R")||flags.has("recursive");
    const splitName=(n:string)=>{
      const i=n.lastIndexOf(".");
      return i>0?[n.slice(0,i),n.slice(i+1)]:[n,""];
    };
    const parsedPathOfOriginal:string[]=parsePath(filePath[0],mods.getNamesFromUuids(dirTree));
    const parsedPathOfCopy:string[]=parsePath(filePath[1],mods.getNamesFromUuids(dirTree));
    const parentOfOriginalName=parsedPathOfOriginal.slice(0,-1);
    const parentOfCopyName=parsedPathOfCopy.slice(0,-1);
    const [originalName,originalType]=splitName(parsedPathOfOriginal.at(-1)!);
    const [copyName,copyType]=splitName(parsedPathOfCopy.at(-1)!);
    const parentOfOriginalUuids=mods.getUuidsFromDirectoryNames(parentOfOriginalName);
    const parentOfCopyUuids=mods.getUuidsFromDirectoryNames(parentOfCopyName);
    const parentOfOriginal=mods.getDirectoryContents(parentOfOriginalUuids).data;
    const original=Object.values(parentOfOriginal).find(x=>
      x.name===originalName
      &&(!originalType||(x as mbfs.File).type===originalType)
    );
    if(!original)return promise[1]({
      name:"NotFoundError",
      message:`cannot stat '${filePath[0]}': No such file or directory`,
    });
    const isDir=original.metadata.typeof.directory;
    if(isDir&&!recursive)return promise[1]({
      name:"InvalidArgumentsError",
      message:`-r not specified; omitting directory '${filePath[0]}'`,
    });
    const now=new Date();
    const cloneObject=(o:mbfs.File|mbfs.Directory,name:string,type?:string):mbfs.File|mbfs.Directory=>{
      const metadata={
        ...structuredClone(o.metadata),
        date:{
          created:now,
          modified:now,
          accessed:now,
        },
      };
      if(o.metadata.typeof.directory)return{
        name,
        data:Object.fromEntries(Object.values(o.data as Record<string,mbfs.File|mbfs.Directory>).map(c=>[crypto.randomUUID(),cloneObject(c,c.name,(c as mbfs.File).type)])),
        metadata,
      }as mbfs.Directory;
      return{
        name,
        type:type||(o as mbfs.File).type,
        data:structuredClone(o.data),
        metadata,
      }as mbfs.File;
    };
    const copy=cloneObject(original,copyName,copyType);
    if(isDir)mods.createDirectory(parentOfCopyUuids,copy as mbfs.Directory);
    else mods.createFile(parentOfCopyUuids,copy as mbfs.File);
    promise[0](true);
  },
  curl:(_command,_scope,mods,setLogs,promise,dirTree:string[],sudo,vars,setVars,keyboardInputBuffer,signal,stdin,wm,...args:string[]):void=>{
    let url:string|undefined,method:string|undefined,body:string|undefined,out:string|undefined,user:string|undefined;
    let include=false,head=false,follow=false;
    const headers:Record<string,string>={};
    const q=[...args];
    while(q.length){
      const a=q.shift()!;
      //expand combined short flags: -sL => -s -L
      if(/^-[a-zA-Z]{2,}$/.test(a)){q.unshift(...a.slice(1).split("").map(c=>"-"+c));continue}
      switch(a){
        case"-X":case"--request":method=q.shift();break;
        case"-H":case"--header":{
          const s=q.shift()??"";
          const c=s.indexOf(":");
          if(c>0)headers[s.slice(0,c).trim()]=s.slice(c+1).trim();
        break}
        case"-d":case"--data":case"--data-raw":body=(body===undefined?"":body+"&")+(q.shift()??"");break;
        case"-u":case"--user":user=q.shift();break;
        case"-A":case"--user-agent":headers["User-Agent"]=q.shift()??"";break;
        case"-o":case"--output":out=q.shift();break;
        case"-i":case"--include":include=true;break;
        case"-I":case"--head":head=true;break;
        case"-L":case"--location":follow=true;break;
        case"-s":case"--silent":break;
        default:
          if(a.startsWith("-"))return promise[1]({name:"InvalidArgumentsError",message:`unknown option: ${a}`});
          url=a;
      }
    }
    if(!url&&stdin!==undefined)url=stdin.trim();
    if(!url)return promise[1]({
      name:"InvalidArgumentsError",
      message:"usage: curl [-X method] [-H header] [-d data] [-u user:pass] [-A agent] [-iILs] [-o file] url",
    });
    if(!/^[a-z]+:\/\//i.test(url))url=`https://${url}`;
    if(user)headers["Authorization"]=`Basic ${btoa(user)}`;
    if(body!==undefined&&!Object.keys(headers).some(k=>k.toLowerCase()==="content-type"))
      headers["Content-Type"]="application/x-www-form-urlencoded";
    const finalMethod=head?"HEAD":method??(body!==undefined?"POST":"GET");
    const cwd:string[]=mods.getNamesFromUuids(dirTree);
    (async()=>{
      await getCurl();
      const r=await libcurl.fetch(url!,{
        method:finalMethod,
        headers,
        body:head?undefined:body,
        redirect:follow?"follow":"manual",
        signal,
      });
      const text=head?"":await r.text();
      const lines:string[]=[];
      if(include||head){
        lines.push(`HTTP ${r.status} ${r.statusText}`.trim());
        r.headers.forEach((v:string,k:string)=>lines.push(`${k}: ${v}`));
        lines.push("");
      }
      if(out){
        const path=parsePath(out,cwd);
        const full=path.at(-1)!;
        const i=full.lastIndexOf(".");
        const[name,type]=i>0?[full.slice(0,i),full.slice(i+1)]:[full,"txt"];
        mods.createFile(mods.getUuidsFromDirectoryNames(path.slice(0,-1)),{
          name,
          type,
          data:text,
          metadata:{
            access:{
              read:{
                administrators:true,
                users:true,
                guests:false
              },
              write:{
                administrators:true,
                users:false,
                guests:false
              }
            },
            date:{
              created:new Date(),
              modified:new Date(),
              accessed:new Date()
            },
            originalCreator:"administrator",
            typeof:{
              system:false,
              directory:false,
              executable:false
            }
          }
        });
      }else lines.push(...text.split("\n"));
      if(lines.length)setLogs(x=>[...x,
        ...lines.flatMap((m,i):logs.LogType[]=>[...(i>0?[{t:"nl"}as logs.LogType]:[]),{t:"l",m}]),
      ]);
    })().then(()=>promise[0](true)).catch((e:Error)=>promise[1]({
      name:e.name||"CurlError",
      message:e.message||String(e),
    }));
  },
  grep:(_command,_scope,mods,setLogs,promise,dirTree:string[],sudo,vars,setVars,keyboardInputBuffer,signal,stdin,wm,...args:string[]):void=>{
    const flags:string[]=args.filter(x=>x.startsWith("-")).map(x=>x.replace("-","").split("")).flat();
    const[pattern,...targets]=args.filter(x=>!x.startsWith("-"));
    const has=(f:string):boolean=>flags.includes(f);
    if(pattern===undefined)return promise[1]({
      name:"InvalidGrepUsage",
      message:"usage: grep [-icnvlwrF] pattern [file ...]",
    });
    if(!targets.length&&!has("r")&&stdin===undefined)return promise[1]({
      name:"InvalidGrepUsage",
      message:"no input files given",
    });
    let re:RegExp;
    try{
      const src=has("F")?pattern.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"):pattern;
      re=new RegExp(has("w")?`\\b(?:${src})\\b`:src,has("i")?"i":"");
    }catch{
      return promise[1]({name:"InvalidPatternError",message:`invalid pattern: ${pattern}`});
    }
    const out:string[]=[];
    const names:string[]=mods.getNamesFromUuids(dirTree);
    const labelOf=(e:mbfs.File|mbfs.Directory):string=>`${e.name}${e.metadata.typeof.directory?"":`.${(e as mbfs.File).type}`}`;
    const find=(dir:mbfs.Directory,fileName:string)=>{
      const key=Object.keys(dir.data).find(x=>
        dir.data[x].name===fileName
        ||(dir.data[x].name===fileName.split(".")[0]
          &&(fileName.split(".")[1]
            ?(dir.data[x] as mbfs.File).type===fileName.split(".")[1]
            :true)));
      return key?dir.data[key]:undefined;
    };
    const grepText=(label:string,text:string,multi:boolean):void=>{
      const hits:string[]=[];
      text.split("\n").forEach((l,i)=>{
        if(re.test(l)===has("v"))return;
        hits.push(`${multi?`${label}:`:""}${has("n")?`${i+1}:`:""}${l}`);
      });
      if(has("c"))out.push(`${multi?`${label}:`:""}${hits.length}`);
      else if(has("l")){if(hits.length)out.push(label);}
      else out.push(...hits);
    };
    const grepFile=(label:string,file:mbfs.File,multi:boolean):void=>grepText(label,String(file.data),multi);
    const walk=(label:string,entry:mbfs.File|mbfs.Directory,multi:boolean):void=>{
      if(!entry.metadata.typeof.directory)return grepFile(label,entry as mbfs.File,multi);
      if(!has("r"))return void out.push(`grep: ${label}: Is a directory`);
      Object.values((entry as mbfs.Directory).data).forEach(c=>walk(`${label.replace(/\/$/,"")}/${labelOf(c)}`,c,true));
    };
    try{
      if(!targets.length&&!has("r")&&stdin!==undefined)grepText("(standard input)",stdin,false);
      else{
        const list:string[]=targets.length?targets:["./"];
        const multi:boolean=list.length>1||has("r");
        for(const t of list){
          const path:string[]=parsePath(t,names);
          const parent:string[]=path.slice(0,-1);
          const entry=path.length?find(mods.getDirectoryContents(mods.getUuidsFromDirectoryNames(parent)),path.slice(-1)[0]):undefined;
          if(entry)walk(t,entry,multi);
          else{
            //"." / ".." / root resolve to a directory path rather than a child entry
            try{walk(t,mods.getDirectoryContents(mods.getUuidsFromDirectoryNames(path)),multi);}
            catch{out.push(`grep: ${t}: No such file or directory`);}
          }
        }
      }
    }catch(e){
      return promise[1]({name:"GrepError",message:(e as Error).message});
    }
    setLogs(x=>[...x,
      ...out.flatMap((m,i):logs.LogType[]=>[...(i>0?[{t:"nl"}as logs.LogType]:[]),{t:"l",m}]),
    ]);
    promise[0](true);
  },
  mv:(command,scope,mods,setLogs,promise,dirTree,sudo,shellVars,setVars,keyboardInputBuffer,signal,stdin,wm,...args)=>{
    const filePath:string[]=args.filter(x=>!x.startsWith("-"));
    if(filePath.length<2)return promise[1]({
      name:"InvalidArgumentsError",
      message:"not enough arguments passed",
    });
    const splitName=(n:string)=>{
      const i=n.lastIndexOf(".");
      return i>0?[n.slice(0,i),n.slice(i+1)]:[n,""];
    };
    const matches=(x:mbfs.File|mbfs.Directory,full:string)=>{
      const[n,t]=splitName(full);
      return x.metadata.typeof.directory?x.name===full:x.name===n&&(!t||(x as mbfs.File).type===t);
    };
    const cwd=mods.getNamesFromUuids(dirTree);
    const parsedPathOfSource:string[]=parsePath(filePath[0],cwd);
    const parsedPathOfDest:string[]=parsePath(filePath[1],cwd);
    const sourceFullName=parsedPathOfSource.at(-1);
    if(!sourceFullName)return promise[1]({
      name:"InvalidArgumentsError",
      message:`cannot move '${filePath[0]}'`,
    });
    const fromUuids=mods.getUuidsFromDirectoryNames(parsedPathOfSource.slice(0,-1));
    const sourceParent=mods.getDirectoryContents(fromUuids).data;
    const found=Object.entries(sourceParent).find(([,x])=>matches(x,sourceFullName));
    if(!found)return promise[1]({
      name:"NotFoundError",
      message:`cannot stat '${filePath[0]}': No such file or directory`,
    });
    const[uuid,original]=found;
    const isDir=original.metadata.typeof.directory;
    if((!original.metadata.access.write.users||original.metadata.typeof.system)&&!sudo)
      throw new OperationRequiresRootError(`Operation requires root`);
    const destDirUuids=(():string[]|undefined=>{try{return mods.getUuidsFromDirectoryNames(parsedPathOfDest)}catch{return undefined}})();
    const toUuids=destDirUuids??mods.getUuidsFromDirectoryNames(parsedPathOfDest.slice(0,-1));
    let rename:Partial<mbfs.File>|Partial<mbfs.Directory>|undefined;
    if(!destDirUuids){
      const destFullName=parsedPathOfDest.at(-1)!;
      const[n,t]=splitName(destFullName);
      rename=isDir?{name:destFullName}:{name:n,type:t||(original as mbfs.File).type};
    }
    try{mods.moveFilesystemObject(fromUuids,uuid,toUuids,rename)}
    catch(e){
      return promise[1]({
        name:(e as Error).name,
        message:(e as Error).message,
      });
    }
    promise[0](true);
  },
  read:(command,scope,mods,setLogs,promise,dirTree,sudo,vars,setVars,keyboardInputBuffer,signal,stdin,wm,...args:string[])=>{
    // > potential usage
    // read -p "Enter your name: " user_name
    // echo "Hello, $user_name!"
    
  },
  ls:(_command,scope,mods,setLogs,promise,dirTree:string[],sudo,vars,setVars,keyboardInputBuffer,signal,stdin,wm,...args:string[]):void=>{
    // new ls post rework
    const filePath:string=args.filter(x=>!x.startsWith("-"))[0]||"./";
    const flags:string[]=args.filter(x=>x.startsWith("-")).map(x=>x.replace("-","").split("")).flat();
    const path:string[]=parsePath(filePath,mods.getNamesFromUuids(dirTree));
    const dir=mods.getDirectoryContents(mods.getUuidsFromDirectoryNames(path));
    const minObjLen:number=getMinLength(Object.keys(dir.data).map(x=>`${dir.data[x].name}${!dir.data[x].metadata.typeof.directory?"."+(dir.data[x] as mbfs.File).type:""}`),1);
    const lMinNameLen:number=getMinLength(Object.keys(dir.data).map(x=>dir.data[x].metadata.originalCreator),1);
    if(flags.length==0){setLogs(x=>[...x,
      ...Object.keys(dir.data).map((key):logs.LogType=>({
        t:"l",
        ...dir.data[key].metadata.typeof.directory
            ?{clr:"Cyan",bold:true}
          :dir.data[key].metadata.typeof.executable
            ?{clr:"BrightGreen",bold:true}
          :{},
        m:`${dir.data[key].name}${dir.data[key].metadata.typeof.directory?"":`.${(dir.data[key]as mbfs.File).type}`}`.padEnd(minObjLen),
      })),
    ]);promise[0](true);}
    if(flags.includes("l")){setLogs(x=>[...x,
      {t:"l",m:`total ${JSON.stringify(dir).length} bytes`},{t:"nl"},
      ...Object.keys(dir.data).map((key,i):logs.LogType[]=>([
        {t:"l",
          m:[//rwx
            dir.data[key].metadata.typeof.directory?"d":"-",
            dir.data[key].metadata.access.read.administrators?"r":"-",
            dir.data[key].metadata.access.write.administrators?"w":"-","x",
            dir.data[key].metadata.access.read.users?"r":"-",
            dir.data[key].metadata.access.write.users?"w":"-","x",
            dir.data[key].metadata.access.read.guests?"r":"-",
            dir.data[key].metadata.access.write.guests?"w":"-",
            dir.data[key].metadata.typeof.directory||dir.data[key].metadata.typeof.executable?"x":"-","."
          ].join(""),
        },{t:"l",m:`1 `,},
        {t:"l",m:`${dir.data[key].metadata.originalCreator}`.padEnd(lMinNameLen),},
        {t:"l",m:`${dir.data[key].metadata.originalCreator}`.padEnd(lMinNameLen),},
        {t:"l",m:`${String(clamp(JSON.stringify(dir.data[key]).length,0,4096))}`.padEnd(5),},
        {t:"l",m:lslFormatDateTime(dir.data[key].metadata.date.modified).padEnd(13),},
        {
          t:"l",
          ...dir.data[key].metadata.typeof.directory?{clr:"Cyan",bold:true}
            :dir.data[key].metadata.typeof.executable?{clr:"BrightGreen",bold:true}:{},
          m:`${dir.data[key].name}${dir.data[key].metadata.typeof.directory?"":`.${(dir.data[key]as mbfs.File).type}`}`,
        },
        ...(Object.keys(dir.data).length-1>i?[{t:"nl"}as logs.LogType]:[])
      ])).flat(),
    ]);promise[0](true);}
  },
  cls:(_command,_scope,_mods,setLogs,promise,):void=>{setLogs([]);promise[0](true);},
  touch:(_command,_scope,mods,_setLogs,promise,dirTree:string[],sudo,vars,setVars,keyboardInputBuffer,signal,stdin,wm,fileName:string):void=>{
    const name=fileName.split(".")[0];
    const type=fileName.split(".")[1]||"txt";
    mods.createFile(dirTree,{
      name,
      type,
      data:"",
      metadata:{
        access:{
          read:{
            administrators:true,
            users:true,
            guests:false
          },
          write:{
            administrators:true,
            users:false,
            guests:false
          }
        },
        date:{
          created:new Date(),
          modified:new Date(),
          accessed:new Date()
        },
        originalCreator:"administrator",
        typeof:{
          system:false,
          directory:false,
          executable:false
        }
      }
    });
    promise[0](true);
  },
  cat:(command,scope,mods,setLogs,promise,dirTree,sudo,vars,setVars,keyboardInputBuffer,signal,stdin,wm,filePath):void=>{
    //no file given but something was piped in: pass it through
    if(!filePath&&stdin!==undefined){
      setLogs(x=>[...x,{t:"l",m:stdin}]);
      return promise[0](true);
    }
    if(!filePath)return promise[1]({name:"InvalidArgumentsError",message:"missing operand"});
    const found=findEntry(mods,parsePath(filePath,mods.getNamesFromUuids(dirTree)));
    if(!found)return promise[1]({name:"NotFoundError",message:`cat: ${filePath}: No such file or directory`});
    if(found.entry.metadata.typeof.directory)return promise[1]({name:"IsADirectoryError",message:`cat: ${filePath}: Is a directory`});
    setLogs(x=>[...x,{t:"l",m:String(found.entry.data)}]);
    promise[0](true);
  },
  tac:(command,scope,mods,setLogs,promise,dirTree,sudo,vars,setVars,keyboardInputBuffer,signal,stdin,wm,filePath):void=>{
    if(!filePath)return promise[1]({name:"InvalidArgumentsError",message:"missing operand"});
    const found=findEntry(mods,parsePath(filePath,mods.getNamesFromUuids(dirTree)));
    if(!found)return promise[1]({name:"NotFoundError",message:`tac: ${filePath}: No such file or directory`});
    setLogs(x=>[...x,{t:"l",m:String(found.entry.data).split("\n").reverse().join("\n")}]);
    promise[0](true);
  },
  chmod:(command,scope,mods,setLogs,promise,dirTree,sudo,vars,setVars,keyboardInputBuffer,signal,stdin,wm,newval,file)=>{
    const found=findEntry(mods,parsePath(file,mods.getNamesFromUuids(dirTree)));
    if(!found)return promise[1]({name:"FileNotFoundError",message:`${file}: No such file or directory`});
    const{parentUuids:newFilePathUUIDs,uuid,entry}=found;
    let metadata=structuredClone(entry.metadata);
    if(newval.match(/(a|u|g|)\+(x|r|w)+/g)){
      const indexOfType:number=newval.indexOf("+")<0?newval.indexOf("-"):newval.indexOf("+");
      const groupArr:string[]=newval[indexOfType]=="+"?newval.split("+"):newval.split("-")[0].split("");
      const guestMod:boolean=groupArr.includes("g");
      const userMod:boolean=groupArr.includes("u");
      const adminMod:boolean=groupArr.includes("a");
      console.log(groupArr,indexOfType);
      if(newval[indexOfType]=="+"||newval[indexOfType]=="-"){
        newval.split("").slice(indexOfType).forEach((x)=>{
          switch(x){
            case"r":
              if(userMod)metadata.access.read.users=newval[indexOfType]=="+";
              if(guestMod)metadata.access.read.guests=newval[indexOfType]=="+";
              if(adminMod)metadata.access.read.administrators=newval[indexOfType]=="+";
            break;
            case"w":
              if(userMod)metadata.access.write.users=newval[indexOfType]=="+";
              if(guestMod)metadata.access.write.guests=newval[indexOfType]=="+";
              if(adminMod)metadata.access.write.administrators=newval[indexOfType]=="+";
            break;
            case"x":metadata.typeof.executable=newval[indexOfType]=="+";break;
            default:console.log("unknown param for chmod: "+x);
          }
        });
      }
    }else if(newval.match(/^[0-7]{3}$/)){
      const permsArr:number[]=newval.split("").map(x=>Number(x)).reverse();
      permsArr.forEach((x,i)=>{
        const currentMod=(["guests","users","administrators"])[i]as keyof mbfs.userPerms;
        switch(x){
          case 7:
            metadata.access.read[currentMod]=true;
            metadata.access.write[currentMod]=true;
            metadata.typeof.executable=true;
          break;
          case 6:
            metadata.access.read[currentMod]=true;
            metadata.access.write[currentMod]=true;
            metadata.typeof.executable=false;
          break;
          case 5:
            metadata.access.read[currentMod]=true;
            metadata.access.write[currentMod]=false;
            metadata.typeof.executable=true;
          break;
          case 4:
            metadata.access.read[currentMod]=true;
            metadata.access.write[currentMod]=false;
            metadata.typeof.executable=false;
          break;
          case 2:
            metadata.access.read[currentMod]=false;
            metadata.access.write[currentMod]=true;
            metadata.typeof.executable=true;
          break;
          case 1:
            metadata.access.read[currentMod]=false;
            metadata.access.write[currentMod]=true;
            metadata.typeof.executable=false;
          break;
          case 0:
            metadata.access.read[currentMod]=false;
            metadata.access.write[currentMod]=false;
            metadata.typeof.executable=false;
          break;
        }
      });
    }
    mods.modifyFilesysteObjectAttributes(newFilePathUUIDs,uuid,{metadata});
    promise[0](true);
  },
  rm:(_command,_scope,mods,_setLogs,promise,dirTree:string[],sudo,vars,setVars,keyboardInputBuffer,signal,stdin,wm,...args:string[]):void=>{
    const filePath=args.find(x=>!x.startsWith("-"));
    const flags=args.filter(x=>x.startsWith("-")).flatMap(x=>x.slice(1).split(""));
    if(!filePath)return promise[1]({name:"InvalidArgumentsError",message:"missing operand"});
    const found=findEntry(mods,parsePath(filePath,mods.getNamesFromUuids(dirTree)));
    if(!found)return flags.includes("f")
      ?promise[0](true)
      :promise[1]({name:"NotFoundError",message:`cannot remove '${filePath}': No such file or directory`});
    const{parentUuids,uuid,entry}=found;
    if((!entry.metadata.access.write.users||entry.metadata.typeof.system)&&!sudo)
      throw new OperationRequiresRootError(`Operation requires root`);
    if(entry.metadata.typeof.directory&&!flags.includes("r")&&!flags.includes("R"))
      throw new OperationRequiresRecursiveFlagError(`Operation requires a recursive flags`);
    mods.deleteFilesystemObject(parentUuids,uuid);
    promise[0](true);
  },
  rmdir:(_command,_scope,mods,_setLogs,promise,dirTree:string[],sudo,vars,setVars,keyboardInputBuffer,signal,stdin,wm,...args:string[]):void=>{
    const targets=args.filter(x=>!x.startsWith("-"));
    const flags=new Set(args.filter(x=>x.startsWith("-")).flatMap(x=>x.startsWith("--")?[x.slice(2)]:x.slice(1).split("")));
    const parents=flags.has("p")||flags.has("parents");
    if(!targets.length)return promise[1]({
      name:"InvalidArgumentsError",
      message:"missing operand",
    });
    const cwd:string[]=mods.getNamesFromUuids(dirTree);
    const fail=(name:string,message:string)=>Object.assign(new Error(message),{name});
    const remove=(path:string[],label:string):void=>{
      const found=findEntry(mods,path);
      if(!found)throw fail("NotFoundError",`failed to remove '${label}': No such file or directory`);
      const{parentUuids,uuid,entry}=found;
      if(!entry.metadata.typeof.directory)throw fail("NotADirectoryError",`failed to remove '${label}': Not a directory`);
      if(Object.keys((entry as mbfs.Directory).data).length)throw fail("DirectoryNotEmptyError",`failed to remove '${label}': Directory not empty`);
      if((!entry.metadata.access.write.users||entry.metadata.typeof.system)&&!sudo)
        throw new OperationRequiresRootError(`Operation requires root`);
      mods.deleteFilesystemObject(parentUuids,uuid);
    };
    try{
      for(const t of targets){
        const path:string[]=parsePath(t,cwd);
        if(!path.length)throw fail("InvalidArgumentsError",`failed to remove '${t}': Invalid argument`);
        remove(path,t);
        //-p: also remove each parent that is now empty, innermost first
        if(parents)for(let i=path.length-1;i>0;i--)remove(path.slice(0,i),path.slice(0,i).join("/"));
      }
    }catch(e){
      return promise[1]({
        name:(e as Error).name,
        message:(e as Error).message,
      });
    }
    promise[0](true);
  },
  mkdir:(_command,_scope,mods,_setLogs,promise,dirTree:string[],sudo,vars,setVars,keyboardInputBuffer,signal,stdin,wm,...args:string[]):void=>{
    const targets:string[]=args.filter(x=>!x.startsWith("-"));
    const flags=new Set(args.filter(x=>x.startsWith("-")).flatMap(x=>x.startsWith("--")?[x.slice(2)]:x.slice(1).split("")));
    const parents:boolean=flags.has("p")||flags.has("parents");
    if(!targets.length)return promise[1]({
      name:"InvalidArgumentsError",
      message:"missing operand",
    });
    const cwd:string[]=mods.getNamesFromUuids(dirTree);
    const fail=(name:string,message:string)=>Object.assign(new Error(message),{name});
    const makeDir=(name:string):mbfs.Directory=>({
      name,
      data:{},
      metadata:{
        access:{
          read:{
            administrators:true,
            users:true,
            guests:false
          },
          write:{
            administrators:true,
            users:false,
            guests:false
          }
        },
        date:{
          created:new Date(),
          modified:new Date(),
          accessed:new Date()
        },
        originalCreator:"administrator",
        typeof:{
          system:false,
          directory:true,
          executable:false
        },
      },
    });
    const findDir=(parent:string[],name:string)=>Object.values(
      mods.getDirectoryContents(mods.getUuidsFromDirectoryNames(parent)).data
    ).find(x=>x.name===name&&x.metadata.typeof.directory);
    try{
      for(const t of targets){
        const path:string[]=parsePath(t,cwd);
        if(!path.length){
          if(parents)continue;
          throw fail("FileExistsError",`cannot create directory '${t}': File exists`);
        }
        if(parents){
          //create every missing segment along the way
          path.forEach((name,i)=>{
            const parent=path.slice(0,i);
            if(!findDir(parent,name))mods.createDirectory(mods.getUuidsFromDirectoryNames(parent),makeDir(name));
          });
          continue;
        }
        const parent:string[]=path.slice(0,-1);
        const name:string=path.at(-1)!;
        let parentUuids:string[];
        try{parentUuids=mods.getUuidsFromDirectoryNames(parent)}
        catch{throw fail("NotFoundError",`cannot create directory '${t}': No such file or directory`)}
        if(findDir(parent,name))throw fail("FileExistsError",`cannot create directory '${t}': File exists`);
        mods.createDirectory(parentUuids,makeDir(name));
      }
    }catch(e){
      return promise[1]({
        name:(e as Error).name,
        message:(e as Error).message,
      });
    }
    promise[0](true);
  },
  whoami:(_command,_scope,_mods,setLogs,promise,):void=>{setLogs(x=>[...x, {t:"l",m:`beansite/administrator`},]);promise[0](true)},
  echo:(_command,_scope,_mods,setLogs,promise,_dirTree:string[],sudo,vars,setVars,keyboardInputBuffer,signal,stdin,wm,...args:string[]):void=>{
    setLogs(x=>[...x,...parseLog(args.join(" "))]);
    promise[0](true);
  }
};
// aliases go here. You can take function from the base function map and just set them to each other
export const functionMap:Record<string,shellFunction>={
  ...functionMapBase,"":()=>{},
  help:(_1,_2,_3,setLogs,promise,)=>{
    setLogs(x=>[...x,
      {t:"l",m:"Available commands:"},{t:"nl"},
      ...Object.keys(functionMapBase).flatMap((x):logs.LogType[]=>{return[{t:"l",m:`  - ${x}`,},{t:"nl"}]}),
    ]);
    promise[0](true);
  },
  dir:functionMapBase.ls!,
  clear:functionMapBase.cls!,
  ll:(...args)=>functionMapBase.ls?.(...args,"-l"),
  "cd..":(...args)=>functionMapBase.cd?.(...args,".."),
};