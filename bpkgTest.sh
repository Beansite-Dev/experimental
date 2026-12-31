#!/bin/bash
# Opens two terminals: one builds and runs bpkg, one runs startDevServer.sh.

ROOT="$(cd "$(dirname "$0")" && pwd)"

open_term() {
  local cmd="$1"
  if command -v gnome-terminal > /dev/null 2>&1; then
    gnome-terminal -- bash -c "$cmd; exec bash"
  elif command -v konsole > /dev/null 2>&1; then
    konsole --hold -e bash -c "$cmd; exec bash"
  elif command -v xfce4-terminal > /dev/null 2>&1; then
    xfce4-terminal --hold -e "bash -c \"$cmd; exec bash\""
  elif command -v x-terminal-emulator > /dev/null 2>&1; then
    x-terminal-emulator -e bash -c "$cmd; exec bash"
  elif command -v xterm > /dev/null 2>&1; then
    xterm -hold -e bash -c "$cmd; exec bash"
  else
    echo "No terminal emulator found. Run this by hand in a terminal: $cmd"
    return 1
  fi
}

open_term "cd '$ROOT/bpkg' && cargo build && cargo run"
open_term "cd '$ROOT' && ./startDevServer.sh"
