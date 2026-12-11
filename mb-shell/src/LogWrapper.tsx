import { ReactNode, ReactElement, useCallback, useEffect, useRef } from "react";
import { useAtom } from "jotai/react";
import { Log } from "./logs";
import { getMaxCharGrid } from "./lib";
import { logAtom, variableAtom } from "./store";
export const LogsWrapper=({children}:{
  children?:ReactNode,
}):ReactElement=>{
  const[logs]=useAtom(logAtom);
  const[,setVars]=useAtom(variableAtom);
  const logContainer=useRef<HTMLDivElement|null>(null);
  const lastGrid=useRef<{x:number;y:number}>({x:-1,y:-1});
  const measure=useCallback(():void=>{
    const element=logContainer.current;
    if(!element)return;
    const{x,y}=getMaxCharGrid(element);
    if(x===lastGrid.current.x&&y===lastGrid.current.y)return;
    lastGrid.current={x,y};
    setVars((vars)=>[
      ...vars.filter(v=>v.name!=="screenX"&&v.name!=="screenY"),
      {name:"screenX",value:`${x}`},
      {name:"screenY",value:`${y}`},
    ]);
  },[setVars]);
  useEffect(()=>{
    const element=logContainer.current;
    if(!element)return;
    measure();
    if(typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(():void=>measure());
    observer.observe(element);
    return()=>observer.disconnect();
  },[measure]);
  useEffect(()=>{
    const element=logContainer.current;
    if(!element)return;
    const timer=setTimeout(()=>element.scrollTo({
      top:element.scrollHeight,
      behavior:"smooth",
    }),50);
    return()=>clearTimeout(timer);
  },[logs]);
  return<div ref={logContainer} className="shell">
    {logs.map((x,i)=><Log logObject={x} key={i}/>)}
    {children}
  </div>;
};
