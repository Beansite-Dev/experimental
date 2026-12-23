const KEY="mb-fs2-sudo-credentials-key";
export const encrypt=(plain:string):string=>{
  const bytes=new TextEncoder().encode(plain);
  const out=new Uint8Array(bytes.length);
  for(let i=0;i<bytes.length;i++)out[i]=bytes[i]^KEY.charCodeAt(i%KEY.length);
  let binary="";
  for(let i=0;i<out.length;i++)binary+=String.fromCharCode(out[i]);
  return btoa(binary);
};
export const decrypt=(cipher:string):string=>{
  let raw:string;
  try{raw=atob(cipher);}
  catch{return "";}
  const bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)^KEY.charCodeAt(i%KEY.length);
  return new TextDecoder().decode(bytes);
};