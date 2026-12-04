# Plans
## general
- add comments you bum (denial said so)
- get rid of useless imports

## mb-test
- add syntax highlighted editor to browser

## mb-fs2
- none :)

## mb-shell
- add a LogWrapper component which handles all styling and log mapping automatically
- add more parameters to get passed from shell to processes
  - in vars array
  - add shell resolution (in chars x chars)
    - this can be calculated i believe using getContentBox or whatever
- implement commands
  - create nano with js/sh (and put it under future pkg manager)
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