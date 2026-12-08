@echo off
setlocal

for %%d in (mb-fs2 mb-shell mb-win mb-test) do (
  pushd "%%d" || exit /b 1
  call corepack use pnpm@latest || exit /b 1
  call pnpm up || exit /b 1
  popd
)

pushd mb-test
call buildAll.bat
popd

endlocal