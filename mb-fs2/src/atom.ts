import { atom } from 'jotai';
import { v4 as uuidv4 } from 'uuid';
import * as z from "zod";
import { applications } from './applications.js';
import { configs } from './configs.js';
import { meta, mkDir, mkFile } from './lib.js';
export const userPermsS=z.object({
  administrators:z.boolean().default(false),
  users:z.boolean().default(false),
  guests:z.boolean().default(false),
});
export const date=z.object({
  created:z.date().default(()=>new Date()).optional(),
  modified:z.date().default(()=>new Date()).optional(),
  accessed:z.date().default(()=>new Date()).optional(),
});
export type UserPermsT=z.infer<typeof userPermsS>;
export const defaultUserPerms=(x:boolean[]=[]):UserPermsT=>userPermsS.keyof().options.reduce((o,k,i)=>({...o,[k]:x[i]}),{})as UserPermsT;
export const userPermsWithDefault=userPermsS.default(defaultUserPerms([false,false,false]));
export const metadata=z.object({
  access:z.object({
    read:userPermsWithDefault,
    write:userPermsWithDefault,
  }),
  date,
  originalCreator:z.string().default("root"),
  typeof:z.object({
    system:z.boolean().default(false),
    directory:z.boolean().default(false),
    executable:z.boolean().default(false),
  }),
});
export const obj=z.object({
  name:z.string(),
  metadata,
});
export const file=obj.extend({
  type:z.string(),
  typeExclusiveMetadata:z.any().optional(),
  data:z.union([
    z.instanceof(Blob),
    z.string(),
    z.boolean().transform(String),
    z.number().transform(String),
  ]),
});
export const dir:z.ZodType<mbfs.Directory,any>=obj.extend({get data(){return z.record(z.uuidv4(),z.union([file,dir]))},});
export namespace mbfs {
  export type userPerms=UserPermsT;
  export type date=z.infer<typeof date>;
  export type metadata=z.infer<typeof metadata>;
  export type obj=z.infer<typeof obj>;
  export type File=z.infer<typeof file>;
  export type Directory=obj&{data:Record<string,File|Directory>};
}
export const fsAtom=atom<mbfs.Directory>(mkDir("root",{
  [uuidv4()]:mkDir("bin",{
    [uuidv4()]:applications.bpkg,
    [uuidv4()]:applications.test,
    [uuidv4()]:applications.dialogTest,
    [uuidv4()]:applications.windowTest,
  },meta("root",true,true)),
  [uuidv4()]:mkDir(".config",{
    [uuidv4()]:configs.wm,
    [uuidv4()]:mkDir("bpkg",{
      [uuidv4()]:mkFile(
        "packages",
        "json",
        "{}",
        meta("bpkg",false,false)
      )
    },meta("root",true,true)),
  },meta("root",true,true)),
  [uuidv4()]:mkDir("home",{
    [uuidv4()]:mkDir("administrator",{},meta("administrator",false,true)),
  },meta("root",true,true)),
  [uuidv4()]:mkFile(
    "README",
    "txt",
    "string or blob go here",
    meta("administrator",false,false)
  ),
},meta("system",true,true,false,true)));