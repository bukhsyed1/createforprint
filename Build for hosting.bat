@echo off
rem Builds the website version of CreateForPrint into the "dist" folder.
rem Upload the contents of "dist" to any static web host (see README).
cd /d "%~dp0"
if not exist node_modules call npm install
call npm run build
if errorlevel 1 ( echo Build failed. & pause & exit /b 1 )
explorer dist
echo.
echo Done. The website is in the "dist" folder that just opened.
pause
