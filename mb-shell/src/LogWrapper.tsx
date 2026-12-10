import { ReactNode, ReactElement, useRef, useEffect } from "react";
import { Log } from "./logs";
export const LogsWrapper=({children,logs}:{
  children?:ReactNode,
  logs:logs.LogType[],
}):ReactElement=>{
  const logContainer=useRef<HTMLDivElement|null>(null);
  // useEffect(()=>{
  //   if(logContainer.current){
  //     const{x,y}=getMaxCharGrid(logContainer.current);
  //     setVars(x=>[...x,
  //       {name:"screenX",value:`${x}`,},
  //       {name:"screenY",value:`${y}`,},
  //     ]);
  //   }
  // },[]);
  useEffect(()=>{
    if(logContainer.current)setTimeout(()=>{logContainer.current!.scrollTo({
      top:logContainer.current!.scrollHeight,
      behavior:'smooth',
    })},50);
  },[logs]);
  return<div ref={logContainer} className="shell">
    {logs.map((x,i)=><Log logObject={x} key={i}/>)}
    {children}
  </div>;
};