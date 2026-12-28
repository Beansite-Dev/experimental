import type { CSSProperties } from "react";
import { Icons } from "enum";

// Look up an icon name from enum's Icons object, or pass a path/url through.
export const resolveIcon=(icon:string):string=>{
  if(!icon)return"";
  return Icons[icon]??icon;
};

export const iconStyle=(icon:string):CSSProperties=>({
  backgroundImage:`url(${resolveIcon(icon)})`,
  backgroundPosition:"center",
  backgroundSize:"contain",
  backgroundRepeat:"no-repeat",
});
