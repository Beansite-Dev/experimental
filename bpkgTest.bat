@echo off
setlocal
set "BPKG_ROOT=%~dp0"

powershell -NoProfile -Command "$q=[char]34; $r=$env:BPKG_ROOT; $c1='Set-Location '+$q+$r+'bpkg'+$q+'; cargo build; if ($LASTEXITCODE -eq 0) { cargo run }'; $c2='Set-Location '+$q+$r+$q+'; bash ./startDevServer.sh'; Start-Process powershell -ArgumentList '-NoExit','-Command',$c1; Start-Process powershell -ArgumentList '-NoExit','-Command',$c2"

endlocal
