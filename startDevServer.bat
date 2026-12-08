@echo off
setlocal

call buildAll.bat || exit /b 1

pushd mb-test || exit /b 1
call pnpm i || exit /b 1
call pnpm dev
popd

endlocal