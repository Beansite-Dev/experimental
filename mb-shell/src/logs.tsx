// this is where I want to handle the components for converting log objects to components that can be passed to the user
// this is a draft of the object format I have in mind:
/*
{
  t:"l"|"nl"|"i" <- l=logs;nl=newlines;i=icons;
  m:string <- on i, this will be an icon id, but typically a string
  clr:string <- a color name ("Red") or a hex code ("#000999")
  bg:string <- same as clr
}
*/
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { ReactElement, ReactNode, createContext, useContext } from 'react';
import { InvalidLogObjectError } from './exceptions';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
//@ts-ignore
import "./logStyles.scss";
declare global{
  namespace logs{
    interface LogBase{t:"l"|"nl"|"i"|"c";}
    type ColorName="Black"|"BrightBlack"|"Gray"|"DarkGray"|"BrightGray"|
      "White"|"BrightWhite"|"Blue"|"DarkBlue"|"BrightBlue"|
      "Green"|"DarkGreen"|"BrightGreen"|"Cyan"|"DarkCyan"|"BrightCyan"|
      "Red"|"DarkRed"|"BrightRed"|"Orange"|"DarkOrange"|"BrightOrange"|
      "Magenta"|"DarkMagenta"|"BrightMagenta"|"Yellow"|"DarkYellow"|"BrightYellow"|
      "Transparent";
    type HexColor=`#${string}`;
    type Color=ColorName|HexColor;
    interface LogMessageBase extends LogBase{
      clr?:Color;
      bg?:Color;
    }
    interface Icon extends LogMessageBase {
      t:"i";
      i:IconDefinition;
    }
    interface Component extends LogMessageBase {
      t:"c";
      c:ReactElement;
    }
    interface NewLine extends LogBase {t:"nl";}
    interface LogMessage extends LogMessageBase {
      t:"l";
      m:string;
      bold?:boolean;
      italic?:boolean;
      underline?:boolean;
    }
    type LogType=logs.LogMessage|logs.Icon|logs.NewLine|logs.Component;
  }
};
const colorMap:Record<logs.ColorName,true>={
  Black:true,BrightBlack:true,Gray:true,DarkGray:true,BrightGray:true,
  White:true,BrightWhite:true,Blue:true,DarkBlue:true,BrightBlue:true,
  Green:true,DarkGreen:true,BrightGreen:true,Cyan:true,DarkCyan:true,BrightCyan:true,
  Red:true,DarkRed:true,BrightRed:true,Orange:true,DarkOrange:true,BrightOrange:true,
  Magenta:true,DarkMagenta:true,BrightMagenta:true,Yellow:true,DarkYellow:true,BrightYellow:true,
  Transparent:true,
};
const colors=Object.keys(colorMap) as logs.ColorName[];
export const DEFAULT_COLORS:Record<logs.ColorName,string>={
  Black:"#0C0C0C",BrightBlack:"#252525",Gray:"#767676",DarkGray:"#454545",BrightGray:"#999",
  White:"#CCCCCC",BrightWhite:"#F2F2F2",Blue:"#0037DA",DarkBlue:"#012456",BrightBlue:"#3B78FF",
  Green:"#13A10E",DarkGreen:"#0b5308",BrightGreen:"#16C60C",Cyan:"#3A96DD",DarkCyan:"#235981",BrightCyan:"#61D6D6",
  Red:"#FF0015",DarkRed:"#860a14",BrightRed:"#E74856",Orange:"#ff7b00",DarkOrange:"#86370a",BrightOrange:"#e77548",
  Magenta:"#881798",DarkMagenta:"#530D5C",BrightMagenta:"#B4009E",Yellow:"#FFCC00",DarkYellow:"#C19C00",BrightYellow:"#F9F1A5",
  Transparent:"transparent",
};
export interface LogColorDefaults{clr:logs.Color;bg:logs.Color;}
export const LogColorContext=createContext<LogColorDefaults>({clr:"White",bg:"Transparent"});
type Style={clr?:logs.Color,bg?:logs.Color,bold?:boolean,italic?:boolean,underline?:boolean};
const tags:{name:string,style:Style}[]=[
  ...colors.map(c=>({name:c,style:{clr:c}})),
  ...colors.map(c=>({name:`bg${c}`,style:{bg:c}})),
  {name:"Bold",style:{bold:true}},
  {name:"Italic",style:{italic:true}},
  {name:"Underline",style:{underline:true}},
].sort((a,b)=>b.name.length-a.name.length);//longest first so prefixes can't shadow each other
export const parseLog=(src:string):logs.LogType[]=>{
  const out:logs.LogType[]=[];
  const stack:Style[]=[];
  let buf="";
  const flush=()=>{
    if(!buf)return;
    out.push({t:"l",m:buf,...stack.reduce((a,s)=>({...a,...s}),{} as Style)});
    buf="";
  };
  for(let i=0;i<src.length;){
    const ch=src[i];
    if(ch==="\n"){flush();out.push({t:"nl"});i++;continue;}
    if(ch==="\\"){
      const rest=src.slice(i+1);
      if(rest.startsWith("End")){flush();stack.pop();i+=4;continue;}
      if(rest.startsWith("n")){flush();out.push({t:"nl"});i+=2;continue;}
      if(rest.startsWith("\\")){buf+="\\";i+=2;continue;}
      //hex codes, e.g. \#000999 or \bg#000999
      const hexTag=rest.match(/^(bg)?#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})/);
      if(hexTag){
        flush();
        const hexColor=`#${hexTag[2]}` as logs.Color;
        stack.push(hexTag[1]?{bg:hexColor}:{clr:hexColor});
        i+=1+hexTag[0].length;
        continue;
      }
      const tag=tags.find(t=>rest.startsWith(t.name));
      if(tag){flush();stack.push(tag.style);i+=1+tag.name.length;continue;}
    }
    buf+=ch;i++;
  }
  flush();
  return out;
};
const isHex=(c?:logs.Color):boolean=>!!c&&c.startsWith("#");
const hexStyle=(c?:logs.Color,bg?:boolean):Record<string,string>=>isHex(c)?(bg?{backgroundColor:c!}:{color:c!}):{};
export const Log=({logObject}:{
  logObject:logs.LogType;
}):ReactElement=>{
  const colorDefaults=useContext(LogColorContext);
  const clr=(logObject as {clr?:logs.Color}).clr??colorDefaults.clr;
  const bg=(logObject as {bg?:logs.Color}).bg??colorDefaults.bg;
  //@ts-ignore
  const style={...hexStyle(clr),...hexStyle(bg,true)};
  switch(logObject.t){
    case "c":return logObject.c;
    case "l":return<span 
      style={style}
      className={`
        logMessage 
        ${logObject.bold?"bold":""}
        ${logObject.italic?"italic":""}
        ${logObject.underline?"underline":""}
        ${isHex(bg)?"":`bg${bg||"Transparent"}`}
        ${isHex(clr)?"":`clr${clr||"White"}`}
      `.replaceAll("\n"," ")}>{logObject.m}</span>;
    case "nl":return<br/>;
    case "i":return<FontAwesomeIcon 
      icon={logObject.i} 
      style={style}
      className={`
        logMessage 
        icon 
        ${isHex(bg)?"":`bg${bg||"Transparent"}`}
        ${isHex(clr)?"":`clr${clr||"White"}`}
      `.replaceAll("\n"," ")}/>;
    default:throw new InvalidLogObjectError("Invalid log object type");
  };
};