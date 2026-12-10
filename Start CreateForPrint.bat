@echo off
rem Double-click to start CreateForPrint. It opens in your web browser.
rem Close this window to stop it.
cd /d "%~dp0"
if not exist node_modules (
  echo First start: installing components, please wait...
  call npm install
)
start "" http://localhost:5178
call npm run dev
