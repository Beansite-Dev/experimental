@echo off
setlocal

for %%d in (mb-fs2 mb-shell mb-win) do (
  echo Building %%d...
  pushd "%%d" || exit /b 1
  call pnpm i || exit /b 1
  call pnpm build || exit /b 1
  popd
)

echo finished!

endlocal#!/bin/bash

set -e

for dir in mb-fs2 mb-shell mb-win; do
  echo "Building $dir..."
  pushd "$dir" > /dev/null
  pnpm i && pnpm build
  popd > /dev/null
done

echo "finished!"