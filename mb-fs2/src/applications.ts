import type { mbfs } from "./atom.js";
declare const __BPKG_SOURCE__: string;
declare const __BPKG_PKG__: string;
const bpkgPkg = JSON.parse(__BPKG_PKG__);
const bpkgPkgData = {...bpkgPkg, versionNumber: Array.isArray(bpkgPkg.version) ? bpkgPkg.version.join(".") : String(bpkgPkg.version ?? "")};
const bpkg = `const pkg=${JSON.stringify(bpkgPkgData)};\n${__BPKG_SOURCE__}`;
export const applications={
  dialogTest:{
    name:"dialogTest",
    type:"js",
    data:`
const DialogContents=({win})=>{
  return(<>
    <h1 style={{color:"blue"}}>test dialog</h1>
    <p>This is a test dialog.</p>
    <button 
      style={{color:"black"}}
      onClick={()=>win.close()}>Okay</button>
  </>);
};
mbshBridge.wm.registerClass({
  name:"StandardDialog",
  def:{
    minSize:{w:200,h:120},
    defaultSize:{w:300,h:160},
    singleton:false,
  },
});
mbshBridge.wm.mountWindow({
  class:"StandardDialog",
  meta:{
    title:"test dialog",
  },
  id:"dialog-1",
  component:DialogContents
});`,
    metadata:{
      access:{
        read:{
          administrators:true,
          users:true,
          guests:false,
        },
        write:{
          administrators:true,
          users:false,
          guests:false,
        },
      },
      date:{
        created:new Date(),
        modified:new Date(),
        accessed:new Date(),
      },
      originalCreator:"root",
      typeof:{
        system:false,
        directory:false,
        executable:true,
      }
    },
  }, 
  windowTest:{
    name:"windowTest",
    type:"js",
    data:`const {useState}=React;
mbshBridge.console.log("Hi from js");
mbshBridge.console.log("initializing component...");
const Counter=()=>{
  const [n,setN]=useState(0);
  return(<>
    <h1 style={{color:"green"}}>test app!</h1>
    <button className="testwinbutton" onClick={()=>setN(n+1)}>clicked {n}</button>
  </>);
};
mbshBridge.console.log("Mounting css...");
const style=document.createElement("style");
style.innerText=".testwinbutton{color:red;}";
document.head.appendChild(style);
mbshBridge.console.log("Registering custom window class...");
mbshBridge.wm.registerClass({
  name:"counter",
  def:{minSize:{w:100,h:100},
  defaultSize:{w:350,h:200},
  singleton:false}
});
mbshBridge.console.log("mounting window...");
mbshBridge.wm.mountWindow({
  class:"counter",
  meta:{
    title:"windowTest: Counter!",
    maximized:false,
    frameless:false,
  },
  id:"counter-1",
  component:Counter
});`,
    metadata:{
      access:{
        read:{
          administrators:true,
          users:true,
          guests:false,
        },
        write:{
          administrators:true,
          users:false,
          guests:false,
        },
      },
      date:{
        created:new Date(),
        modified:new Date(),
        accessed:new Date(),
      },
      originalCreator:"root",
      typeof:{
        system:false,
        directory:false,
        executable:true,
      }
    },
  }, 
  test:{
    name:"test",
    type:"sh",
    data:`echo "this is a test. waiting \\Blue1000...\\End\\n";
wait 1000;
echo "waiting \\Blue10000...\\End\\n";
wait 10000;
echo "finished\\n";`,
    metadata:{
      access:{
        read:{
          administrators:true,
          users:true,
          guests:false,
        },
        write:{
          administrators:true,
          users:false,
          guests:false,
        },
      },
      date:{
        created:new Date(),
        modified:new Date(),
        accessed:new Date(),
      },
      originalCreator:"root",
      typeof:{
        system:false,
        directory:false,
        executable:true,
      }
    },
  },
  bpkg:{
    name:"bpkg",
    type:"js",
    data:bpkg,
    metadata:{
      access:{
        read:{
          administrators:true,
          users:true,
          guests:false,
        },
        write:{
          administrators:true,
          users:false,
          guests:false,
        },
      },
      date:{
        created:new Date(),
        modified:new Date(),
        accessed:new Date(),
      },
      originalCreator:"root",
      typeof:{
        system:false,
        directory:false,
        executable:true,
      }
    },
  },
}satisfies Record<string,mbfs.File>;