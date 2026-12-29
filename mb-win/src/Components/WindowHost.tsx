import { memo, useMemo } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { 
  windowsAtom, 
  windowClassDefAtom, 
  focusWindowAtom, 
  patchRectAtom, 
  getWindowAtoms, 
  closeWindowAtom, 
  // openWindowAtom, 
  patchMetaAtom 
} from "../store";
import { Window } from "./Window";
export const WinHost=()=>{
  const uuids=useAtomValue(windowsAtom);
  return<>{uuids.map((uuid,i)=><Win key={uuid} uuid={uuid} z={i}/>)}</>;
};
const Win=memo(({uuid,z}:{uuid:string,z:number})=>{
  const{base,meta:metaAtom,rect:rectAtom}=getWindowAtoms(uuid);
  const meta=useAtomValue(metaAtom);
  const rect=useAtomValue(rectAtom);
  const classDef=useAtomValue(windowClassDefAtom)[base.class];
  const patchRect=useSetAtom(patchRectAtom);
  const focus=useSetAtom(focusWindowAtom);
  const close=useSetAtom(closeWindowAtom);
  const setMeta=useSetAtom(patchMetaAtom);
  const win=useMemo(()=>({
    uuid,
    close:()=>close(uuid),
    focus:()=>focus(uuid),
    minimize:()=>setMeta({uuid,patch:{minimized:true}}),
    toggleMaximize:()=>setMeta({uuid,patch:{maximized:!meta.maximized}}),
    setTitle:(title:string)=>setMeta({uuid,patch:{title}}),
  }),[uuid,close,focus,setMeta,meta.maximized]);
  const Comp=base.component;
  if(!classDef)return null;
  return<Window
    {...{rect,meta,z,classDef,minSize:classDef.minSize,uuid,close,setMeta}}
    onFocus={()=>focus(uuid)}
    onRectChange={patch=>patchRect({uuid,patch})}>
      <Comp {...{win,meta}}/>
  </Window>;
});