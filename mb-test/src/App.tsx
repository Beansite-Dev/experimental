import { Fragment, useEffect, useRef, useState, type ReactElement } from "react";
import { useFileSystem, type mbfs } from "mb-fs2";
import { Log, useShell } from "mb-shell";
import { Taskbar, useWindows, useWmConfig, WinHost, type mbwin } from "mb-win";
import "./app.scss";
import "mb-shell/style.css";
// import "mb-win/style.css";//!not needed anyore
const Browser=({scope,fsMod,directoryTree}:{
  scope:mbfs.Directory;
  fsMod:ReturnType<typeof useFileSystem>[3];
  directoryTree:string[];
}):ReactElement=>{
  const[openFile,setOpenFile]=useState<mbfs.File|null>(null);
  return(<><div className="browser">
    <div className="nav">
      <span>browser</span>
      <div className="hrv"/>
      <button onClick={()=>{fsMod.enterParentDirectory();}}>^parent dir</button>
      <button onClick={()=>{
        fsMod.createFile(directoryTree,{
          name:"NewFile",
          type:"txt",
          data:"new file",
          metadata:{
            access:{
              read:{
                administrators:true,
                users:true,
                guests:false,
              },
              write:{
                administrators:true,
                users:false,
                guests:false,
              },
            },
            date:{
              created:new Date(),
              modified:new Date(),
              accessed:new Date(),
            },
            originalCreator:"administrator",
            typeof:{
              system:false,
              directory:false,
              executable:false,
            }
          },
        });
      }}>+file</button>
      <button onClick={()=>{
        fsMod.createDirectory(directoryTree,{
          name:"NewDir",
          data:{},
          metadata:{
            access:{
              read:{
                administrators:true,
                users:true,
                guests:false,
              },
              write:{
                administrators:true,
                users:false,
                guests:false,
              },
            },
            date:{
              created:new Date(),
              modified:new Date(),
              accessed:new Date(),
            },
            originalCreator:"administrator",
            typeof:{
              system:false,
              directory:true,
              executable:false,
            }
          },
        });
      }}>+dir</button>
    </div>
    {Object.keys(scope.data).map(x=>{
      const n=scope.data[x],m=n.metadata as {typeof?:{directory?:boolean}}|undefined;
      return(<div className="child" key={x} onClick={()=>{
        if(m?.typeof?.directory)fsMod.enterDirectoryFromScope(x);
        else setOpenFile(n as mbfs.File);
      }}>
        <span>{n.name as string}</span>
        <span>{(m?.typeof?.directory?"[dir]":`.${(scope.data[x]as mbfs.File).type}`)as string}</span>
        <div className="hrv"/>
        <span style={{fontSize:".5rem",opacity:".75"}}>uuid:{x}</span>
        <div className="hrv"/>
        <button onClick={(e)=>{
          e.preventDefault();
          e.stopPropagation();
          fsMod.deleteFilesystemObject(directoryTree,x);
        }}>delete</button>
        <button onClick={(e)=>{
          e.preventDefault();
          e.stopPropagation();
          fsMod.modifyFilesysteObjectAttributes(directoryTree,x,{name:prompt("new name?")||n.name});
        }}>rename</button>
        {!m?.typeof?.directory?
        <button onClick={(e)=>{
          e.preventDefault();
          e.stopPropagation();
          //@ts-expect-error
          fsMod.modifyFilesysteObjectAttributes(directoryTree,x,{type:prompt("new type?")||n.type});
        }}>change type</button>:null}
      </div>);
    })}
  </div><br/>
  {openFile?<div className="openFile">
    <div style={{marginBottom:"2px"}} className="nav">
      {`${openFile.name}.${openFile.type}`}
      <div className="hrv"/>
      <button onClick={()=>setOpenFile(null)}>close file</button>
    </div>
    {openFile.data as string}
  </div>:null}<br/></>);
};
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
    <span style={{minHeight:"1rem !important",display:"block"}}>
      dir tree: {fsMod.getNamesFromUuids(directoryTree).join("/")||"(empty...)"}
    </span>
    <hr/>
    <button className={tab===0?"active":""} onClick={()=>setTab(0)}>Current Scope</button>
    <button className={tab===1?"active":""} onClick={()=>setTab(1)}>Full Filesystem</button><br/>
    {tab===0?JSON.stringify(scope,null,"  "):null}
    {tab===1?JSON.stringify(filesystem,null,"  "):null}
  </>;
};