import { ReactNode, ReactElement, useCallback, useEffect, useRef, useMemo } from "react";
import { useAtom } from "jotai/react";
import { Log } from "./logs";
import { getMaxCharGrid } from "./lib";
import { logAtom, variableAtom } from "./store";
import { LogColorContext, type LogColorDefaults } from "./logs";
export const LogsWrapper=({children,colors}:{
  children?:ReactNode,
  colors?:Partial<Record<string,string> & {clr?:logs.Color;bg?:logs.Color}>,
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
  const colorDefaults:LogColorDefaults=useMemo(()=>({
    clr:(colors?.clr as logs.Color)?? "White",
    bg:(colors?.bg as logs.Color)?? "Transparent",
  }),[colors]);
  const cssVars=useMemo<React.CSSProperties>(()=>{
    const out:Record<string,string>={};
    if(!colors)return out;
    for(const key of Object.keys(colors)){
      if(key==="clr"||key==="bg")continue;
      const val=colors[key];
      if(typeof val==="string"){
        out[`--clr-${key}`]=val;
        out[`--bg-${key}`]=val;
      }
    }
    return out as React.CSSProperties;
  },[colors]);
  return<LogColorContext.Provider value={colorDefaults}>
    <div ref={logContainer} className="shell" style={cssVars}>
      {logs.map((x,i)=><Log logObject={x} key={i}/>)}
      {children}
    </div>
  </LogColorContext.Provider>;
};