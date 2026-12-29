@echo off
setlocal
title Knowledge Canvas - Local Service
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -STA -ExecutionPolicy RemoteSigned -File "%~dp0app\server.ps1"
if errorlevel 1 pause
endlocal
