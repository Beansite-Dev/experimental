import type{mbfs,modTypes}from"mb-fs2";
import{decrypt}from"mb-fs2";
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
export let sudoAuthenticated=false;
export const isSudoAuthenticated=():boolean=>sudoAuthenticated;
export const resetSudoAuthenticated=():void=>{sudoAuthenticated=false;};
export const readPassword=async(
  prompt:string,
  setLogs:(update:any)=>void,
  keyboardInputBuffer:{getValue:()=>string[]},
  signal:AbortSignal,
):Promise<string>=>{
  setLogs((x:any)=>[...x,{t:"l",m:prompt}]);
  const start=keyboardInputBuffer.getValue().length;
  let i=start;
  let buf="";
  while(!signal.aborted){
    await sleep(50);
    const keys=keyboardInputBuffer.getValue();
    if(keys.length<=i)continue;
    for(;i<keys.length;i++){
      const key=keys[i];
      if(key==="Enter"){setLogs((x:any)=>[...x,{t:"nl"}]);return buf;}
      if(key==="Backspace"){if(buf.length)buf=buf.slice(0,-1);continue;}
      if(key==="Ctrl+c"||key==="Escape"){setLogs((x:any)=>[...x,{t:"nl"}]);throw{name:"Interrupted",message:"interrupted"};}
      if(typeof key==="string"&&key.length===1)buf+=key;
    }
  }
  throw{name:"AbortError",message:"interrupted"};
};
export const loadSudoUsers=(mods:modTypes):{username:string;password:string}[]=>{
  try{
    const uuids=mods.getUuidsFromDirectoryNames([".config","sudo"]);
    const dir=mods.getDirectoryContents(uuids);
    const entry=Object.values(dir.data).find((x:any)=>!x?.metadata?.typeof?.directory&&x?.name==="passwd")as mbfs.File|undefined;
    if(!entry)throw new Error("missing passwd");
    const json=decrypt(String(entry.data));
    const parsed=JSON.parse(json);
    if(Array.isArray(parsed))return parsed as{username:string;password:string}[];
    if(parsed&&typeof parsed==="object")return[parsed as{username:string;password:string}];
  }catch{}
  return[{username:"root",password:"root"}];
};
export const verifySudoPassword=(username:string,password:string,mods:modTypes):boolean=>{
  return loadSudoUsers(mods).some(u=>u.username===username&&u.password===password);
};
export const requestSudo=async(opts:{
  username?:string;
  mods:modTypes;
  setLogs:(update:any)=>void;
  keyboardInputBuffer:{getValue:()=>string[]};
  signal:AbortSignal;
}):Promise<boolean>=>{
  if(sudoAuthenticated)return true;
  const username=opts.username??"root";
  try{
    const pw=await readPassword(`[sudo] password for ${username}: `,opts.setLogs,opts.keyboardInputBuffer,opts.signal);
    if(verifySudoPassword(username,pw,opts.mods)){sudoAuthenticated=true;opts.setLogs((x:any)=>[...x,{t:"nl"}]);return true;}
    opts.setLogs((x:any)=>[...x,{t:"l",m:"Sorry, try again.",clr:"Red"},{t:"nl"}]);
    return false;
  }catch{return false;}
};