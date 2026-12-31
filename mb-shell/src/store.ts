import { atom } from 'jotai';
export const logAtom=atom<logs.LogType[]>([]);
export declare namespace mbsh {
  interface ShellVariable {
    name:string;
    value:any;
  }
  interface ShellCommandBase {
    commandOfOrigin:string;
    subcommand:string;
    invoker:string;
    i?:number;
  }
  interface StandardShellCommand extends ShellCommandBase{invoker:"";}
  interface NewLineShellCommand extends ShellCommandBase{invoker:"newline";}
  interface SingleAmpersandCommand extends ShellCommandBase{invoker:"&";}
  interface DoubleAmpersandCommand extends ShellCommandBase{invoker:"&&";}
  interface BarCommand extends ShellCommandBase{invoker:"|";}
  interface FileOriginShellCommand extends ShellCommandBase{invoker:"file";}
  interface SubstitutionOriginShellCommand extends ShellCommandBase{invoker:"substitution";}
  type ShellCommand=StandardShellCommand
    |BarCommand
    |FileOriginShellCommand
    |NewLineShellCommand
    |SubstitutionOriginShellCommand
    |SingleAmpersandCommand
    |DoubleAmpersandCommand;
  type wmFunctionType<P=any>=(props:P)=>Promise<boolean>;
  interface wm {
    mountWindow?:wmFunctionType;
    closeWindow?:wmFunctionType;
    focusWindow?:wmFunctionType;
    registerClass?:wmFunctionType;
  }
}
export const shellStartTime=Date.now();
export const variableAtom=atom<mbsh.ShellVariable[]>([
  {
    name:"HOME",
    value:"/home/administrator/"
  },
  {
    name:"maxStorage",
    value:"500mb"
  },
  {
    name:"?",
    value:0
  },
  {
    name:"$",
    value:1
  },
  {
    name:"PWD",
    value:"/"
  },
  {
    name:"USER",
    value:"administrator"
  },
  {
    name:"HOSTNAME",
    value:"localhost"
  },
  {
    name:"SHELL",
    value:"mbsh"
  },
  {
    name:"SECONDS",
    value:0
  },
  {
    name:"OS",
    value:"Beansite Experimental Project 9.0"
  },
  {
    name:"KERNEL",
    value:"9.14-zen"
  },
  {
    name:"PACKAGES",
    value:"122"
  },
  {
    name:"DE",
    value:"Beansite Test Gui"
  },
  {
    name:"CPU",
    value:"Intel Celeron N4020 (2) @ 2.800GHz"
  },
  {
    name:"MEMORY",
    value:"3805"
  }
]);
export const keyboardInputBufferAtom=atom<string[]>([]);
export const keyboardInputBufferDerivedAtom=atom(
  (get)=>{return{getValue:():string[]=>get(keyboardInputBufferAtom),};},
  (get,set,key:string)=>{
    const nextValue=[...get(keyboardInputBufferAtom),key];
    set(keyboardInputBufferAtom,nextValue);
    return nextValue;
  }
);
export const commandHistoryAtom=atom<string[]>([]);
export const positionInCommandHistoryAtom=atom<number>(-1);
