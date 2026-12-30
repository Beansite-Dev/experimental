# Plans
## general
- add comments you bum (denial said so)
- get rid of useless imports

## mb-test
- none :)

## mb-fs2
- none :)

## mb-shell
- add shell vars for utils
  - $? for exit status
  - $$ for pid
  - $PWD for past working dir
  - $USER (and have neofetch refrence this)
  - $HOSTNAME (same as above, allow to be renamed)
  - $SHELL
  - $SECONDS for runtime secs
- move shell interpretter to bin and have is use dot files for config (instead of hardcoded in ts) and use file pointers to handle default *.sh runtime
- assign pids to applications upon execution (this can just be another key in the running scripts array object)
  - have pid passed down to js scriptsE
- to js compiler, allow js files to register their own library functions to an atom or something, allowing newer files to then use other file's library functions within themselves (under mbshBridge.libRegistry.*/setLibRegistryFunction(name:string,filePointer:path[]) or something like that)
  - this can be done by defined js functions as strings that are appended to the top of the js runtime or defined to window so that the script can see and use them on runtime.
- add an init system that reads from links in a folder and runs scripts and can be bridged using functions passed to js runtime scripts
- shell file scripts will not properly use redirect operators

## bpkg
- define a variable with the contents of `pkg.json` at the top app.js scripts so they can read their own versions numbers on runtime
  - allow main executables to be designated in bundled files somehow

## mb-win
- add easy themeing system via properties
- add icons
- pwa's?
  - allow creating an "app" that is an embed of a website
    - to extend this, instead of just making it embed the page I want it to fetch using libcurl.js and rebuild the app to run within our own sandbox, similar to serverless proxies -t
  - block it from causing infinity mirror (or not)
    - this should be allowed, i think itd be fun -t

## beansite 8.2 (placeholder name)
- none :]