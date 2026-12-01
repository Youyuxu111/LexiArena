@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo   Starting Liu Ji You Yue ...
echo   Browser will open at http://localhost:3000
echo   Press Ctrl+C to stop.
echo.
start "" /min cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:3000"
node server.js
echo.
echo   Server stopped. Press any key to close.
pause >nul
