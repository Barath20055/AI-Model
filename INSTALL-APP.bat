@echo off
set "SCRIPT=%~dp0INSTALL-APP.ps1"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%"
if errorlevel 1 pause
