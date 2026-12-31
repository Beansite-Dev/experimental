import { useSetAtom } from "jotai";
import { useEffect, useMemo } from "react";
import { type mbfs, useFileSystem } from "mb-fs2";
import { openWindowAtom, closeWindowAtom, focusWindowAtom, registerWindowClassAtom } from "./store";
export const useWindows=()=>({
  open:useSetAtom(openWindowAtom),
  close:useSetAtom(closeWindowAtom),
  focus:useSetAtom(focusWindowAtom),
  registerClass:useSetAtom(registerWindowClassAtom),
});
const findDir=(root:mbfs.Directory,names:string[]):mbfs.Directory|undefined=>names.reduce<mbfs.Directory|undefined>((d,n)=>d&&Object.values(d.data).find(x=>x.metadata.typeof.directory&&x.name===n) as mbfs.Directory|undefined,root);
const findFile=(d:mbfs.Directory,name:string,type:string):mbfs.File|undefined=>Object.values(d.data).find(x=>!x.metadata.typeof.directory&&x.name===name&&(x as mbfs.File).type===type) as mbfs.File|undefined;
export const useWmConfig=(setVars?:(update:any)=>void)=>{
  const[fs]=useFileSystem();
  const dir=useMemo(()=>findDir(fs,[".config","wm"]),[fs]);
  const scss=dir?String(findFile(dir,"style","scss")?.data??""):"";
  useEffect(()=>{
    let dead=false;
    const el=document.createElement("style");
    el.dataset["wm"]="style";
    document.head.append(el);
    if(scss)import("sass").then(({compileString})=>{
      if(!dead)el.textContent=compileString(scss).css;
    }).catch(e=>console.error("wm style.scss failed to compile:",e));
    if(setVars){
      setVars((prev:any[])=>[
        ...(prev??[]).filter((v:any)=>v.name!=="DE"),
        {name:"DE",value:"MBWIN 8.2"},
      ]);
    }
    return()=>{dead=true;el.remove();};
  },[scss]);
  return dir;
};