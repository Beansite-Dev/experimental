# Plans
## general
- add comments you bum (denial said so)
- add git submodules for mb-fs2


## mb-fs2
- none :)

## mb-shell
- add ability for command and apps to read their respective configs in `/.config`
  - it should be able to contain anything, like text documents of `.json` or even `.css` for the wm
  - there should be a js bridge function to be able to read, modify, and create the directory in `/.config`
    - this is for security i think maybe
- implement commands
  - rmdir (should b easy)
  - Create a package manager that can fetch from a github repo
    - put neofetch under that repo so it has to be installed
    - simply make the package manager put sh files in bin
    - add a sources config in `/.config`
- shell file scripts will not properly use redirect operators
- fix cat being weird and giving a weird array error or whatever
- add ability to mount css fro js files using mbshBridge
- add an alias for mbshBridge
- add command to refresh styling based om `/.config/wm`. Should be generic and implemented to work with whatever wm is provided


## mb-win
- add easy themeing system via properties
- add more meta keys that allow for more customizing, like frameless windows
- add an enum package with the same icons from beansite 8.1
- allow wm to read files under `/.config/wm/` to allow for different styling of the wm using css/scss files

## beansite 8.2 (placeholder name)
- make filesystem persistent