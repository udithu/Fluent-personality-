@echo off
title Fluent Personality - Launcher
echo Starting Fluent Personality Backend and Frontend...

where node >nul 2>&1
if %errorlevel%==0 (
  set "NODE_BIN=node"
  set "NPM_BIN=npm.cmd"
) else (
  if exist "%TEMP%\nodejs-portable\node.exe" (
    set "PATH=%TEMP%\nodejs-portable;%PATH%"
    set "NODE_BIN=%TEMP%\nodejs-portable\node.exe"
    set "NPM_BIN=%TEMP%\nodejs-portable\npm.cmd"
  ) else (
    echo [ERROR] Node.js is not installed. Please install Node.js LTS from https://nodejs.org/
    pause
    exit /b 1
  )
)

start "Fluent Personality Backend" cmd /k "cd /d "%~dp0backend" && "%NODE_BIN%" src/server.js"
timeout /t 2 /nobreak >nul
start "Fluent Personality Frontend" cmd /k "cd /d "%~dp0frontend" && "%NPM_BIN%" run dev"
timeout /t 3 /nobreak >nul
start http://localhost:5173

echo.
echo Website is starting at: http://localhost:5173
echo Backend API is running at: http://localhost:5000
echo Keep the two black terminal windows open while using the site.
pause
