import { useEffect, useRef, useState, type ReactElement } from "react";
import { Log, useShell } from "mb-shell";
import { Taskbar, useWindows, useWmConfig, WinHost, type mbwin } from "mb-win";
import "./app.scss";
import "mb-shell/style.css";
import { Browser } from "./Browser";
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
const Shell=({logs,mods,dirTree,textAreaInputs,running}:{
  logs:ReturnType<typeof useShell>[0];
  dirTree:ReturnType<typeof useShell>[5];
  mods:ReturnType<typeof useShell>[6];
  textAreaInputs:ReturnType<typeof useShell>[7];
  running:boolean;
}):ReactElement=>{
  const scrollContainerRef=useRef<HTMLDivElement|null>(null);
  useEffect(()=>{if(scrollContainerRef.current) 
    setTimeout(()=>scrollContainerRef.current!.scrollTo({
      top:scrollContainerRef.current!.scrollHeight,
      behavior:'smooth',
    }),100);
  },[logs]);
  return<div ref={scrollContainerRef} className="shell">
    {logs.map((x,i)=><Log logObject={x} key={i}/>)}<br/><br/>
    <div 
      style={textAreaInputs.style}
      // style={{visibility:running?"hidden":"visible"}} 
      className="shellInputWrapper"
    >
      /{mods.getNamesFromUuids(dirTree).join("/")}&nbsp;{">"}&nbsp;
      <textarea {...(textAreaInputs as React.ComponentProps<"textarea">)}/><br/>
    </div>
  </div>;
};
const TestComponent=({}):ReactElement=><h1>this is a test component</h1>;
const WinWrapper=({open,close,focus}:{
  open:ReturnType<typeof useWindows>["open"];
  close:ReturnType<typeof useWindows>["close"];
  focus:ReturnType<typeof useWindows>["focus"];
}):ReactElement=>{
  return<div className="WinHost">
    <div className="nav">
      <span>windows manager preview</span>
      <div className="hrv"/>
      <button onClick={()=>open({
        class:"StandardWindow",
        id:"testwin",
        component:TestComponent,
        meta:{title:"Test Window"},
      })}>+window</button>
      <div className="hrv"/>
      <span>tasks:</span>
      <Taskbar/>
    </div>
    <div className="winWrapper">
      <WinHost/>
    </div>
  </div>;
};
const JsonViewer=({data}:{data:string})=>{
  return<SyntaxHighlighter language="json" style={vscDarkPlus}>
    {data}
  </SyntaxHighlighter>;
}
export const App=({}):ReactElement=>{
  const wmDir=useWmConfig();
  const{open,close,focus,registerClass}=useWindows();
  const wm={
    mountWindow:async(args:Parameters<typeof open>[0])=>{open(args);return true;},
    closeWindow:async(uuid:string)=>{close(uuid);return true;},
    focusWindow:async(uuid:string)=>{focus(uuid);return true;},
    registerClass:async(args:Parameters<typeof registerClass>[0])=>{registerClass(args);return true;},
  };
  const[
    logs,
    setLogs,
    interpreter,
    filesystem,
    scope,
    directoryTree,
    fsMod,
    textAreaInputs,
    running,
  ]=useShell(wm);
  const[tab,setTab]=useState<number>(0);
  return<>
    <h1>mb-test</h1>
    <WinWrapper {...{open,close,focus}}/>
    <Shell {...{logs,mods:fsMod,dirTree:directoryTree,textAreaInputs,running}}/>
    <Browser {...{scope,fsMod,directoryTree}}/>
    <hr/>
    <button className={tab===0?"active":""} onClick={()=>setTab(0)}>Current Scope</button>
    <button className={tab===1?"active":""} onClick={()=>setTab(1)}>Full Filesystem</button><br/>
    <JsonViewer
      data={tab===0?JSON.stringify(scope,null,"  ")
      :tab===1?JSON.stringify(filesystem,null,"  "):""}/>
  </>;
};