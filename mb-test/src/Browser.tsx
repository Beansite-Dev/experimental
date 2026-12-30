import type { mbfs, useFileSystem } from "mb-fs2";
import { type ReactElement, useState, useRef, useEffect } from "react";
import { Fragment } from "react/jsx-runtime";
import BlobImageViewer from "./blobViewer";
import { uploadFile } from "./fileUploadHandler";
import { parsePath } from "mb-shell";
import EditorImport from 'react-simple-code-editor';
const Editor=((EditorImport as any).default??EditorImport) as typeof EditorImport;
//@ts-ignore
import { highlight, languages } from 'prismjs/components/prism-core';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-javascript';
import 'prismjs/themes/prism.css';
export const Browser=({scope,fsMod,directoryTree}:{
  scope:mbfs.Directory;
  fsMod:ReturnType<typeof useFileSystem>[3];
  directoryTree:string[];
}):ReactElement=>{
  const[openFile,setOpenFile]=useState<{uuid:string,path:string[],file:mbfs.File}|null>(null);
  const[buffer,setBuffer]=useState("");
  const open=(uuid:string,file:mbfs.File)=>{
    setOpenFile({uuid,path:[...directoryTree],file});
    setBuffer(typeof file.data==="string"?file.data:"");
  };
  useEffect(()=>{console.log(openFile);},[openFile]);
  const editable=!!openFile&&typeof openFile.file.data==="string";
  const dirty=!!openFile&&buffer!==openFile.file.data;
  const fileInputRef=useRef<HTMLInputElement>(null);
  const save=()=>{
    if(!openFile)return;
    const{uuid,path,file}=openFile;
    try{
      fsMod.modifyFilesystemObjectAttributes(path,uuid,{
        data:buffer,
        metadata:{...file.metadata,date:{...file.metadata.date,modified:new Date()}},
      });
      setOpenFile({...openFile,file:{...file,data:buffer}});
    }catch(e){alert((e as Error).message);}
  };
  const[display,setDisplay]=useState<"none"|"block">("none");
  const pathEntryInputRef=useRef<HTMLInputElement|null>(null);
  const pathBarInputHandler=(input:string)=>{
    const parsedPath=parsePath(
      input,
      fsMod.getNamesFromUuids(fsMod.getCurrentDirTree()));
    const uuidArray=fsMod.getUuidsFromDirectoryNames(parsedPath);
    fsMod.enterDirectoryFromPath(uuidArray);
  };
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
            },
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
            },
          },
        });
      }}>+dir</button>
      <button onClick={()=>{fileInputRef.current?.click();}}>upload file</button>
      <input
        type="file"
        ref={fileInputRef}
        onChange={async(e)=>{
          for(const f of e.target.files??[])
            try{await uploadFile(fsMod,directoryTree,f)}
            catch(err){console.error(err)}
          e.target.value="";
        }}
        style={{display:'none'}}/>
    </div>
    <div className="pathDisplay" onClick={()=>{
      setDisplay("block");
      setTimeout(()=>pathEntryInputRef.current?.focus(),0);
    }}>
      <input
        type="text"
        className="pathEntryInput"
        style={{display}}
        ref={pathEntryInputRef}
        onKeyDown={(e)=>{if(e.key=="Enter"){
          e.preventDefault();
          pathBarInputHandler(e.currentTarget.value);
          e.currentTarget.blur();
        }}}
        onBlur={(e)=>{
          e.currentTarget.value=`/${fsMod.getNamesFromUuids(fsMod.getCurrentDirTree()).join("/")}`;
          setDisplay("none");
        }}
        defaultValue={`/${fsMod.getNamesFromUuids(fsMod.getCurrentDirTree()).join("/")}`}
      />
      <button 
        onClick={(e)=>{
          e.preventDefault();
          e.stopPropagation();
          fsMod.enterDirectoryFromPath([])
        }}
        className="pathEntry" 
        style={{color:"#909090"}}>(root)</button>
      <span>/</span>
      {fsMod.getNamesFromUuids(fsMod.getCurrentDirTree()).map((x,i)=><Fragment key={btoa(x)}>
        <button className="pathEntry" onClick={(e)=>{
          e.preventDefault();
          e.stopPropagation();
          fsMod.enterDirectoryFromPath(fsMod.getCurrentDirTree().slice(0,i+1));
        }}>{x}</button>
        <span>/</span>
      </Fragment>)}
    </div>
    {Object.keys(scope.data).map(x=>{
      const n=scope.data[x],m=n.metadata as {typeof?:{directory?:boolean}}|undefined;
      return(<div className="child" key={x} onClick={()=>{
        if(m?.typeof?.directory)fsMod.enterDirectoryFromScope(x);
        else open(x,n as mbfs.File);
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
          fsMod.modifyFilesystemObjectAttributes(directoryTree,x,{name:prompt("new name?")||n.name});
        }}>rename</button>
        {!m?.typeof?.directory?
          <button onClick={(e)=>{
            e.preventDefault();
            e.stopPropagation();
            //@ts-expect-error
            fsMod.modifyFilesystemObjectAttributes(directoryTree,x,{type:prompt("new type?")||n.type});
          }}>change type</button>:null}
      </div>);
    })}
  </div><br/>
  {openFile?<div className="openFile">
    <div style={{marginBottom:"2px"}} className="nav">
      {`${openFile.file.name}.${openFile.file.type}`}{dirty?" *":""}
      <div className="hrv"/>
      <button onClick={()=>setOpenFile(null)}>close file</button>
      <button disabled={!editable||!dirty} onClick={save}>save buffer</button>
    </div>
    {openFile.file.data instanceof Blob&&openFile.file.data.type.startsWith('image/')
      ?<BlobImageViewer imageBlob={openFile.file.data}/>
      :null}

    <Editor
      value={buffer}
      onValueChange={setBuffer}
      readOnly={!editable}
      highlight={code=>{
        const g=languages[openFile.file.type];
        return g?highlight(code,g,openFile.file.type):code.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      }}
      onKeyDown={e=>{if((e.ctrlKey||e.metaKey)&&e.key==="s"){e.preventDefault();save()}}}
      padding={10}
      style={{
        fontFamily:'"Fira code","Fira Mono",monospace',
        fontSize:12,
      }}
    />
    {/* <textarea
      id="notepad"
      value={buffer}
      readOnly={!editable}
      onChange={e=>setBuffer(e.target.value)}
      onKeyDown={e=>{if((e.ctrlKey||e.metaKey)&&e.key==="s"){e.preventDefault();save();}}}
    /> */}
  </div>:null}<br/></>);
};