const defaultSource="https://raw.githubusercontent.com/Beansite-Dev/bpkg/main/repo/pkglist.json";
const verNum=[4,9,48];
const cfgDir=[".config","bpkg"];
const barWidth=20;
const barSymbols={fill:"█",empty:"░"};//█░ or #-
const barWrapperSymbols={start:"║",end:"║"};// [] or ||
const circleIcon=["◢","◣","◤","◥"];
const throttleMs=50;
const statusColors={ok:"Green",warn:"Yellow",info:"Cyan",dim:"Gray",bad:"Red"};
const aliases={i:"install",u:"update",r:"remove",h:"help",v:"version",l:"list",q:"list",query:"list"};
const listOps=["--notinstalled","--installed","--all","help"];
const{mods,cwd}=mbshBridge;
const{parsePath,parseLog}=mbshBridge.lib;
const{setLogs}=mbshBridge;
const hasLive=typeof setLogs==="function";
const paint=(clr,s)=>`\\${clr}${s}\\End`;
const log=(m)=>mbshBridge.console.log(m);
const err=(m)=>log(`\\n\\bgBlack\\RedError:\\End ${m}`);
const warn=(m)=>log(paint(statusColors.warn,m));
const msg=(e)=>e instanceof Error?e.message:String(e);
const ver=(v)=>v.join(".");
const versionChecker=(a,b)=>{
  for(let i=0;i<Math.max(a.length,b.length);i++){
    const d=(a[i]??0)-(b[i]??0);
    if(d)return d;
  }
  return 0;
};
const formatBytes=(n)=>n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(1)} KB`:`${(n/1048576).toFixed(1)} MB`;
const shortenName=(url)=>new URL(url).pathname.split("/").filter(Boolean).slice(-2).join("/");
const decode=(b)=>new TextDecoder().decode(b);
const concat=(chunks,len)=>{
  const out=new Uint8Array(len);
  let o=0;
  for(const c of chunks){
    out.set(c,o);
    o+=c.length;
  }
  return out;
};

const isDir=(n)=>!!n.metadata.typeof.directory;
const fileMeta=(exec=false)=>{
  const now=new Date();
  return{
    access:{read:{administrators:true,users:true,guests:true},write:{administrators:true,users:false,guests:false}},
    date:{created:now,modified:now,accessed:now},
    originalCreator:"bpkg",
    typeof:{system:false,directory:false,executable:exec},
  };
};
const dirMeta=()=>({...fileMeta(),originalCreator:"bpkg",typeof:{system:false,directory:true,executable:false}});
const split=(n)=>{
  const dot=n.lastIndexOf(".");
  return dot>0?{name:n.slice(0,dot),type:n.slice(dot+1)}:{name:n,type:""};
};
const findFile=(dir,n)=>{
  const{name,type}=split(n);
  return Object.entries(mods.getDirectoryContents(dir).data).find(([,v])=>!isDir(v)&&v.name===name&&v.type===type)?.[0];
};
const ensureDir=(names)=>{
  const uuids=[];
  for(const name of names){
    const hit=Object.entries(mods.getDirectoryContents(uuids).data).find(([,v])=>isDir(v)&&v.name===name);
    uuids.push(hit?hit[0]:mods.createDirectory(uuids,{name,data:{},metadata:dirMeta()}));
  }
  return uuids;
};
const readJson=(n,fallback)=>{
  try{
    const dir=mods.getUuidsFromDirectoryNames(cfgDir);
    const id=findFile(dir,n);
    return id?JSON.parse(mods.getFilesystemObjectInfo(dir,id).data):fallback;
  }catch{return fallback;}
};
const writeDb=(db)=>{
  const dir=ensureDir(cfgDir);
  const id=findFile(dir,"packages.json");
  const data=JSON.stringify(db,null,2);
  id?mods.modifyFilesysteObjectAttributes(dir,id,{data}):mods.createFile(dir,{name:"packages",type:"json",data,metadata:fileMeta()});
};
const save=(db)=>{
  try{writeDb(db);}
  catch(e){err(`could not save packages.json: ${msg(e)}`);}
};
const removeFiles=(paths)=>{
  for(const p of paths){
    const parts=parsePath(p,cwd);
    const n=parts.pop();
    try{
      const dir=mods.getUuidsFromDirectoryNames(parts);
      const id=findFile(dir,n);
      if(id)mods.deleteFilesystemObject(dir,id);
    }catch{}
  }
};
const fresh=(u)=>{
  const x=new URL(u);
  if(x.hostname==="raw.githubusercontent.com")x.searchParams.set("t",Date.now());
  return x.href;
};
const barSegments=(label,got,total,state)=>{
  const ratio=state==="done"?1:total?Math.min(got/total,1):0;
  const fill=Math.round(ratio*barWidth);
  const pct=total||state==="done"?`${Math.round(ratio*100)}% `:"";
  const info=state==="fail"?"failed":`${pct}${formatBytes(got)}`;
  return[
    {m:`${label} ${barWrapperSymbols.start}`,clr:statusColors.dim},
    {m:barSymbols.fill.repeat(fill),clr:state==="fail"?statusColors.bad:statusColors.ok},
    {m:barSymbols.empty.repeat(barWidth-fill),clr:statusColors.dim},
    {m:barWrapperSymbols.end,clr:statusColors.dim},
    {m:` ${info}`,clr:state==="done"?statusColors.ok:statusColors.info},
  ].filter(x=>x.m);
};
const barText=(...a)=>barSegments(...a).map(s=>paint(s.clr,s.m)).join("");
const barParts=(...a)=>{
  const r=parseLog(barText(...a));
  return Array.isArray(r)?r:[r];
};
const makeBar=(label)=>{
  if(!hasLive)return(got,total,state)=>{if(state!=="run")log(barText(label,got,total,state));};
  const first=barParts(label,0,0,"run");
  let parts=first;
  let last=0;
  setLogs(p=>[...p,...first,{t:"nl"}]);
  return(got,total,state)=>{
    const now=Date.now();
    if(state==="run"&&now-last<throttleMs)return;
    last=now;
    const prev=parts;
    if(state!=="run"){
      setLogs(p=>{
        const i=p.indexOf(prev[0]);
        if(i<0)return p;
        const nl=p[i+prev.length]?.t==="nl"?1:0;
        return[...p.slice(0,i),...p.slice(i+prev.length+nl)];
      });
      log(barText(label,got,total,state));
      return;
    }
    const next=barParts(label,got,total,state);
    parts=next;
    setLogs(p=>{
      const i=p.indexOf(prev[0]);
      return i<0?p:[...p.slice(0,i),...next,...p.slice(i+prev.length)];
    });
  };
};
const makeCircle=(label)=>{
  let parts=null;
  let idx=0;
  let last=0;
  let started=false;
  if(!hasLive){
    return(state)=>{
      if(!started){started=true;log(`${paint(statusColors.info,circleIcon[0])} ${label}`);}
      if(state==="fail")log(`${paint(statusColors.bad,"✗")} ${label}`);
    };
  }
  parts=parseLog(`${paint(statusColors.info,circleIcon[0])} ${label}`);
  if(!Array.isArray(parts))parts=[parts];
  setLogs(p=>[...p,...parts,{t:"nl"}]);
  return(state)=>{
    const now=Date.now();
    const prev=parts;
    if(state!=="run"){
      setLogs(p=>{
        const i=p.indexOf(prev[0]);
        if(i<0)return p;
        const nl=p[i+prev.length]?.t==="nl"?1:0;
        return[...p.slice(0,i),...p.slice(i+prev.length+nl)];
      });
      if(state==="fail")log(`${paint(statusColors.bad,"✗")} ${label}`);
      return;
    }
    if(now-last<throttleMs)return;
    last=now;
    idx=(idx+1)%circleIcon.length;
    const next=parseLog(`${paint(statusColors.info,circleIcon[idx])} ${label}`);
    const nextArr=Array.isArray(next)?next:[next];
    parts=nextArr;
    setLogs(p=>{
      const i=p.indexOf(prev[0]);
      return i<0?p:[...p.slice(0,i),...nextArr,...p.slice(i+prev.length)];
    });
  };
};
const fetchBytes=async(url)=>{
  const update=makeBar(shortenName(url));
  let got=0;
  let total=0;
  try{
    const res=await fetch(fresh(url),{cache:"no-store"});
    if(!res.ok)throw new Error(`${res.status} ${res.statusText} @ ${url}`);
    total=Number(res.headers.get("content-length"))||0;
    const reader=res.body?.getReader();
    if(!reader){
      const buf=new Uint8Array(await res.arrayBuffer());
      update(buf.length,buf.length,"done");
      return buf;
    }
    const chunks=[];
    while(true){
      const{done,value}=await reader.read();
      if(done)break;
      chunks.push(value);
      got+=value.length;
      update(got,total,"run");
    }
    update(got,total,"done");
    return concat(chunks,got);
  }catch(e){
    update(got,total,"fail");
    throw e;
  }
};
const getJson=async(url)=>JSON.parse(decode(await fetchBytes(url)));
const getText=async(url)=>decode(await fetchBytes(url));
const loadPkgs=async()=>{
  const saved=readJson("sources.json",[]);
  const sources=Array.isArray(saved)?saved.filter(s=>typeof s==="string"&&s):[];
  const out=[];
  if(!sources.length){
    warn("no sources found in /.config/bpkg/sources.json, using default");
    sources.push(defaultSource);
  }
  const updateCircle=makeCircle("fetching package lists...");
  updateCircle("run");
  for(const source of sources){
    updateCircle("run");
    log(`source ${paint(statusColors.info,source)}`);
    try{
      const data=await getJson(source);
      const items=await Promise.all(data.pkgs.map(async x=>{
        try{
          const target=new URL(x,source).href;
          const pkg=await getJson(target);
          return{source,path:x,target,pkg};
        }catch(e){
          warn(`skipping ${x}: ${msg(e)}`);
        }
      }));
      out.push(...items.filter(Boolean));
    }catch(e){
      err(`could not load source ${source}: ${msg(e)}`);
    }
  }
  updateCircle("done");
  return out;
};
const download=({pkg,target})=>Promise.all(pkg.bundledFiles.map(async f=>({f,data:await getText(new URL(f.src,target).href)})));
const install=async(entry,db,old)=>{
  const{pkg,path,source}=entry;
  const files=await download(entry);
  const written=[];
  if(old)removeFiles(old.installedFiles);
  try{
    for(const{f,data}of files){
      const dest=parsePath(f.destination,cwd);
      const{name,type}=split(f.name);
      mods.createFile(ensureDir(dest),{name,type,data,metadata:fileMeta(dest[0]==="bin")});
      written.push(`/${[...dest,f.name].join("/")}`);
    }
  }catch(e){
    removeFiles(written);
    if(old)delete db[pkg.name];
    throw e;
  }
  db[pkg.name]={...pkg,source,path,installedFiles:written};
};

const pkgNameFromPath=(path)=>path.split("/")[1];
const printBanner=()=>{
  log(`\\n\\n`+paint("BrightMagenta","          :##%%%=   "));
  log(paint("BrightMagenta","         *###%%%%%+ "));
  log(paint("BrightMagenta","       :+####%%%%%@-"));
  log(`${paint("BrightMagenta","      =.-####%%%%%@=")}  ------`);
  log(`${paint("BrightMagenta","   .+*+*#####%%%%%%:")}  Bpkg v${verNum.join(".")}`);
  log(`${paint("BrightMagenta"," .+*****#####%%%%%- ")}  Copyright (c) 2025-2026 Beansite Dev Group`);
  log(`${paint("BrightMagenta",".++*****#####%%%%:  ")}  ------`);
  log(paint("BrightMagenta","-++*****#####%%=    "));
  log(paint("BrightMagenta",".++*****#####-      "));
  log(paint("BrightMagenta","  .+****#*-         "));
};
const cmdHelp=()=>log("Available operations:\\n  - install *package* (alias i)\\n  - update *package* (alias u)\\n  - remove *package* (alias r)\\n  - version *package* (alias v)\\n  - --version\\n  - list *operation* (alias q/l)");
const cmdInstall=async(op,args)=>{
  const force=args.includes("--force");
  const reqs=args.filter(a=>!a.startsWith("--"));
  const db=readJson("packages.json",{});
  const names=reqs.length?reqs:op==="update"?Object.keys(db):[];
  if(!names.length){
    err(op==="update"?"no packages installed":"no packages specified");
    return;
  }
  const r=await loadPkgs();
  log(paint(statusColors.ok,"synced"));
  const pick=(n,old)=>r.find(x=>x.pkg.name===n&&x.source===old?.source)??r.find(x=>x.pkg.name===n);
  const missing=names.filter(n=>!pick(n,db[n]));
  if(missing.length){
    err(`package${missing.length>1?"s":""} not found: ${missing.join(", ")}`);
    return;
  }
  for(const n of names){
    const old=db[n];
    const entry=pick(n,old);
    const v=entry.pkg.version;
    if(op==="update"&&!old){
      err(`${n} is not installed`);
      continue;
    }
    log(paint(statusColors.dim,`${n}: installed ${old?ver(old.version):"none"}, available ${ver(v)} (${entry.source})`));
    if(old&&!force&&versionChecker(v,old.version)<=0){
      log(`${paint(statusColors.info,`${n}@${ver(old.version)}`)} is up to date`);
      continue;
    }
    try{
      await install(entry,db,old);
      log(old?`${paint(statusColors.ok,"Updated")} ${paint(statusColors.info,n)} ${ver(old.version)} -> ${paint(statusColors.ok,ver(v))}`:`${paint(statusColors.ok,"Installed")} ${paint(statusColors.info,`${n}@${ver(v)}`)}`);
    }catch(e){err(`failed to install ${n}: ${msg(e)}`);}
  }
  save(db);
};
const cmdRemove=(args)=>{
  const db=readJson("packages.json",{});
  if(!args.length){
    err("no packages specified");
    return;
  }
  let changed=false;
  for(const n of args){
    const old=db[n];
    if(!old){
      err(`${n} is not installed`);
      continue;
    }
    removeFiles(old.installedFiles);
    delete db[n];
    changed=true;
    log(`${paint(statusColors.ok,"Removed")} ${paint(statusColors.info,`${n}@${ver(old.version)}`)}`);
  }
  if(changed)save(db);
};
const cmdVersion=(args)=>{
  //installed versions come from /.config/bpkg/packages.json
  const db=readJson("packages.json",{});
  if(!args.length){
    err("no package specified");
    return;
  }
  for(const n of args){
    const info=db[n];
    if(!info){
      err(`Package ${n} is not installed`);
      continue;
    }
    log(paint(statusColors.info,`${n}@${ver(info.version)}`));
  }
};
const cmdList=async(args)=>{
  if(!args.length){
    log("Available operations");
    for(const n of listOps)log(n);
    return;
  }
  const bad=args.find(n=>!listOps.includes(n));
  if(bad){
    err(`bpkg: Invalid Operation ${bad}`);
    return;
  }
  if(args.includes("help")){
    log(paint(statusColors.info,"--all"));
    log("  Lists all packages available on the bpkg database");
    log(paint(statusColors.info,"--installed"));
    log("  Lists any packages that the user has installed");
    log(paint(statusColors.info,"--notinstalled"));
    log("  Lists any packages on the bpkg database that are not installed");
    return;
  }
  const installed=readJson("packages.json",{});
  if(args.includes("--installed")){
    log("Installed Packages:");
    for(const n in installed)log(paint(statusColors.info,`${n}@${ver(installed[n].version)}`));
  }
  if(!args.includes("--all")&&!args.includes("--notinstalled"))return;
  const data=await getJson(defaultSource);
  const names=data.pkgs.map(pkgNameFromPath);
  if(args.includes("--all")){
    log("All Packages:");
    for(const n of names)log(paint(statusColors.info,n));
  }
  if(args.includes("--notinstalled")){
    log("Not Installed Packages:");
    for(const n of names)if(!installed[n])log(paint(statusColors.info,n));
  }
};
const commands={
  install:args=>cmdInstall("install",args),
  update:args=>cmdInstall("update",args),
  remove:cmdRemove,
  version:cmdVersion,
  list:cmdList,
  help:cmdHelp,
};
const main=async()=>{
  const raw=mbshBridge.args[1];
  if(!raw){
    err("no operation specified (run \"bpkg help\" for help)");
    return;
  }
  const op=Object.hasOwn(aliases,raw)?aliases[raw]:raw;
  const args=mbshBridge.args.slice(2);
  if(Object.hasOwn(commands,op))return commands[op](args);
  if(mbshBridge.args.includes("--version"))return printBanner();
  err(`unknown operation: ${op}`);
};
main().catch(mbshBridge.console.error);