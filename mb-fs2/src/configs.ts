import { v4 as uuidv4 } from 'uuid';
import { meta, mkDir, mkFile } from "./lib.js";
export const configs={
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
  .mb-titlebar{
    display: flex;
    justify-content: flex-start;
    align-items: center;
    padding: 2px;
    height: 24px;
    color: #101010;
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