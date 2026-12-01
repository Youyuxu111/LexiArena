@echo off
chcp 65001 >nul
cd /d "%~dp0"
title 六级有约 - 分享给朋友
echo.
echo  ==========================================
echo   六级有约 · 公网分享
echo  ==========================================
echo.
echo  正在启动本地服务...
start "六级有约服务端" /min cmd /c "node server.js"
echo  正在建立 Cloudflare 公网隧道，请稍候约 10 秒...
echo.
echo  下面窗口出现 https://xxxx.trycloudflare.com 即是发给朋友的链接
echo  这条链接不设 60 分钟过期；只要窗口不关就能一直用
echo  游戏期间请保持本窗口和服务端窗口开启
echo.
"%~dp0cloudflared.exe" tunnel --url http://localhost:3000
echo.
echo  隧道已断开，按任意键关闭。
pause >nul
