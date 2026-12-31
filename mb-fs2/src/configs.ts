import { v4 as uuidv4 } from 'uuid';
import { meta, mkDir, mkFile } from "./lib.js";
import { encrypt } from "./crypto.js";
declare const __WM_STYLE__:string;
const wmStyle=__WM_STYLE__;
declare const __BPKG_PKG__:string;
const bpkgPkg=JSON.parse(__BPKG_PKG__);
const bpkgInstalled={
  ...bpkgPkg,
  source:"https://raw.githubusercontent.com/Beansite-Dev/bpkg/main/repo/pkglist.json",
  path:"./bpkg/pkg.json",
  installedFiles:["/bin/bpkg.js"],
};
export const configs={
  bpkg:mkDir("bpkg",{
    [uuidv4()]:mkFile(
      "packages",
      "json",
      JSON.stringify({bpkg:bpkgInstalled},null,2),
      meta("bpkg",false,false)
    ),
    [uuidv4()]:mkFile(
      "sources",
      "json",
      `["https://raw.githubusercontent.com/Beansite-Dev/bpkg/main/repo/pkglist.json"]`,
      meta("bpkg",false,false)
    )
  },meta("root",true,true)),
  systemb:mkDir("systemb",{
    [uuidv4()]:mkDir("init",{},meta("root",true,true)),
    [uuidv4()]:mkDir("lib",{},meta("root",true,true)),
    [uuidv4()]:mkDir("fileHandlers",{},meta("root",true,true)),
  },meta("root",true,true)),
  sudo:mkDir("sudo",{
    [uuidv4()]:mkFile(
      "passwd",
      "db",
      encrypt(JSON.stringify([{username:"root",password:"root"}])),
      meta("root",true,false)
    ),
  },meta("root",true,true)),
  wm:mkDir("wm",{[uuidv4()]:mkFile("style","scss",wmStyle,meta("root",false,false)),},meta("root",true,true)),
} 