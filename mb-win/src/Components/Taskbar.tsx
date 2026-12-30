import { useAtomValue, useSetAtom } from "jotai";
import type { ReactElement } from "react";
import { closeWindowAtom, focusWindowAtom, getWindowAtoms, patchMetaAtom, patchRectAtom, windowClassDefAtom, windowsAtom } from "../store";
import { motion } from "motion/react";
import { iconStyle } from "../icons";
const TaskbarChild=({uuid,z,fullList}:{uuid:string,z:number,fullList:string[]}):ReactElement=>{
  const{base,meta:metaAtom,rect:rectAtom}=getWindowAtoms(uuid);
  const meta=useAtomValue(metaAtom);
  const rect=useAtomValue(rectAtom);
  const classDef=useAtomValue(windowClassDefAtom)[base.class];
  const focus=useSetAtom(focusWindowAtom);
  const close=useSetAtom(closeWindowAtom);
  const setMeta=useSetAtom(patchMetaAtom);
  return<motion.button onClick={()=>{
    setMeta({uuid,patch:{minimized:!meta.minimized,},});
    focus(uuid);
  }}>
    {/* @ts-ignore */}
    {meta.icon?<motion.span className="Icon" style={{display:"inline-block",width:16,height:16,verticalAlign:"middle",...iconStyle(meta.icon)}}/>:null}
    {meta.title}
  </motion.button>
};
export const Taskbar=({}):ReactElement=>{
  const uuids=useAtomValue(windowsAtom);
  return<>
    {uuids.map((x,i)=><TaskbarChild fullList={uuids}uuid={x}key={x}z={i}></TaskbarChild>)}
  </>;
};