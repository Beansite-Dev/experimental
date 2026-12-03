import type{ mbfs,modTypes }from'mb-fs2';
const createBlob=(data:Uint8Array)=>
  new Blob([new Uint8Array(data)]);
const toData=(b:Uint8Array,f:File):string|Blob=>{
  if(!b.includes(0))try{return new TextDecoder("utf-8",{fatal:true}).decode(b)}catch{}
  return new Blob([createBlob(b)],{type:f.type});
};
export const uploadFile=async(mods:modTypes,dir:string[],file:File,exec=false):Promise<string>=>{
  const dot=file.name.lastIndexOf("."),when=new Date(file.lastModified);
  return mods.createFile(dir,{
    name:dot>0?file.name.slice(0,dot):file.name,
    type:dot>0?file.name.slice(dot+1):"",
    data:toData(new Uint8Array(await file.arrayBuffer()),file),
    typeExclusiveMetadata:{mime:file.type,size:file.size},
    metadata:{
      access:{read:{administrators:true,users:true,guests:true},write:{administrators:true,users:false,guests:false}},
      date:{created:when,modified:when,accessed:new Date()},
      originalCreator:"root",
      typeof:{system:false,directory:false,executable:exec},
    },
  } as mbfs.File);
};