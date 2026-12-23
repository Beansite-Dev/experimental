import { v4 as uuidv4 } from 'uuid';
import { meta, mkDir, mkFile } from "./lib.js";
import { encrypt } from "./crypto.js";
export const configs={
  bpkg:mkDir("bpkg",{
    [uuidv4()]:mkFile(
      "packages",
      "json",
      "{}",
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
  wm:mkDir("wm",{
    [uuidv4()]:mkFile(
      "style",
      "scss",
      `.Window {
  background: #ffffff90;
  display: flex !important;
  flex-direction: column;
  padding: 2px;
  gap: 2px;
  backdrop-filter: blur(8px);
  &,*{color: #101010;}
  .mb-titlebar{
    display: flex;
    justify-content: flex-start;
    align-items: center;
    padding: 2px;
    height: 24px;
    .Title{
      font-size: .875rem;
      width: 100%;
      user-select: none;
    }
  }
  &.minimized{
    display: none !important;
  }
  &.maximized{
    height: 100% !important;
    width: 100% !important;
    transform: translate(0px,0px) !important;
  }
  &.frameless {
    .Contents {
      height: 100%;
      width: 100%;
      position: absolute;
      overflow: auto;
      background: #fff;
      top: 50%;
      left: 50%;
      translate: -50% -50%;
    } 
  }
  .Contents {
    height: calc(100% - 24px - 2px);
    overflow: auto;
    background: #fff;
  }
}`,
      meta("root",false,false)
    ),
  },meta("root",true,true)),
} 