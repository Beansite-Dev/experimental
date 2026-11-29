import type { mbfs } from "./atom.js";
export const perms=(administrators:boolean,users:boolean,guests:boolean):mbfs.userPerms=>({administrators,users,guests,});
export const meta=(originalCreator:string,system:boolean,directory:boolean,executable=false,guestRead=false):mbfs.metadata=>({
  access:{
    read:perms(true,true,guestRead),
    write:perms(true,false,false),
  },
  date:{
    created:new Date(),
    modified:new Date(),
    accessed:new Date(),
  },
  originalCreator,
  typeof:{system,directory,executable,},
});
export const mkDir=(name:string,data:Record<string,mbfs.File|mbfs.Directory>,metadata:mbfs.metadata):mbfs.Directory=>({name,data,metadata,});
export const mkFile=(name:string,type:string,data:string|Blob,metadata:mbfs.metadata):mbfs.File=>({name,type,data,metadata,});