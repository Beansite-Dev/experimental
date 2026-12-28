import { motion } from "motion/react";
import { useRef, type ReactElement, type ReactNode } from "react";
import { Rnd } from "react-rnd";
import type { mbwin } from "../types";
import { iconStyle } from "../icons";
type WindowProps={
  rect:mbwin.WindowRect,
  meta:mbwin.WindowMeta,
  z:number,
  minSize:mbwin.WindowDimension,
  onFocus:()=>void,
  onRectChange:(patch:Partial<mbwin.WindowRect>)=>void,
  children?:ReactNode,
  uuid:string,
  close:any,
  setMeta:any,
  classDef:mbwin.WindowClassDef,
};
export const Window=({
  rect,
  meta,
  z,
  classDef,
  minSize,
  onFocus,
  onRectChange,
  children,
  uuid,
  close,
  setMeta
}:WindowProps):ReactElement=>{
  const winRef=useRef(null);
  return<Rnd
    position={{x:rect.x,y:rect.y}}
    size={{width:rect.w,height:rect.h}}
    minWidth={minSize.w}
    minHeight={minSize.h}
    bounds="parent"
    ref={winRef}
    dragHandleClassName="mb-titlebar"
    className={`
      Window 
      ${meta.minimized&&classDef.ability.minimize?"minimized":""}
      ${meta.maximized&&classDef.ability.maximize?"maximized":""}
      ${meta.frameless?"frameless":""}
    `.replace(/\s+/g, " ").trim()}
    enableResizing={!meta.maximized}
    disableDragging={meta.maximized}
    style={{zIndex:z}}
    id={`win${uuid}`}
    onMouseDown={onFocus}
    onDragStop={(_e,d)=>onRectChange({x:d.x,y:d.y})}
    onResizeStop={(_e,_dir,el,_delta,pos)=>onRectChange({x:pos.x,y:pos.y,w:el.offsetWidth,h:el.offsetHeight})}>
      <motion.div className="mb-titlebar">
        {meta.icon?<motion.span className="Icon" style={{width:16,height:16,...iconStyle(meta.icon)}}/>:null}
        <motion.span className="Title">{meta.title}</motion.span>
        {classDef.buttons.minimize?<motion.button onClick={()=>{
          setMeta({
            uuid,
            patch:{minimized:true,},
          });
        }}>-</motion.button>:null}
        {classDef.buttons.maximize?<motion.button onClick={()=>{
          setMeta({
            uuid,
            patch:{maximized:!meta.maximized,},
          });
          onFocus();
        }}>{!meta.maximized?"+":"/"}</motion.button>:null}
        {classDef.buttons.close?<motion.button onClick={()=>{
          if(classDef.ability.close)close(uuid);
        }}>x</motion.button>:null}
      </motion.div>
      <motion.div className="Contents">{children}</motion.div>
  </Rnd>;
}