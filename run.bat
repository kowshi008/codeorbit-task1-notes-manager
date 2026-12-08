@echo off
title CodeOrbit Notes Manager
cd /d "%~dp0backend"
if not exist node_modules (
  echo Installing packages, please wait...
  call npm install
)
start "" cmd /c "timeout /t 3 >nul & start http://localhost:3000"
echo Server starting on http://localhost:3000  (Press Ctrl+C to stop)
call npm start
pause
