@echo off
setlocal
title UG MARKET Backend
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo Node.js was not found on this computer.
  echo Install Node.js 22 LTS from https://nodejs.org and try again.
  echo.
  pause
  exit /b 1
)

node --disable-warning=ExperimentalWarning --experimental-strip-types server.ts --open

echo.
echo The backend has stopped.
pause
endlocal
