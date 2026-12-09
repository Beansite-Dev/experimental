# Plans
## general
- add comments you bum (denial said so)
- get rid of useless imports

## Bug Fixes
- cd enters directory before moving to a new line

## mb-test
- none :)

## mb-fs2
- none :)

## mb-shell
- add a LogWrapper component which handles all styling and log mapping automatically
- add more parameters to get passed from shell to processes in vars array
  - add a general wm type and/or parameter scheme var so apps can know how to tap into the wm properly and if compatability exists (kinda like wayland and x)
  - add max storage by finding out max jotai atom size or whatever is the limiting factor
    - should indexdb storage atom for the filesystem (which can take up more disk space) but keep everything else in ram
  - add shell resolution (in chars x chars)
    - allow js to detect this by making mb-shell pass a ref, allowing the creator to manually assign the container
    - if no ref is provided, use the logWrapper dimensions
    - this can be calculated i believe using getContentBox or whatever
- to js compiler, allow js files to register their own library functions to an atom or something, allowing newer files to then use other file's library functions within themselves (under mbshBridge.libRegistry.*/setLibRegistryFunction(name:string,function:whatever) or something like that)
- shell file scripts will not properly use redirect operators

## bpkg 
- add command to update every pkg that is installed (that is not up to date)
- make bpkg a package in of itself so it can be updated using itself (with special access to prevent race conditions)
- make bpkg repos store older versions
- make a web interface for updating bpkg (good opertunity to learn rust ig)

## mb-win
- add easy themeing system via properties
- add an enum package with the same icons from beansite 8.1
- pwa's?
  - allow creating an "app" that is an embed of a website
    - to extend this, instead of just making it embed the page I want it to fetch using libcurl.js and rebuild the app to run within our own sandbox, similar to serverless proxies -t
  - block it from causing infinity mirror (or not)
    - this should be allowed, i think itd be fun -t

## beansite 8.2 (placeholder name)
- make filesystem persistent