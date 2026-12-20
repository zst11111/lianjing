@echo off
cd /d "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Node.js 22+ is required. https://nodejs.org/
 pause
 exit /b 1
)
node.exe server.mjs --open
if errorlevel 1 pause
