@echo off
title Joker's Wild Memory Launcher
setlocal
set "SCRIPT_DIR=%~dp0"

if not exist "%SCRIPT_DIR%dist\index.html" (
  echo Game build not found at "%SCRIPT_DIR%dist\index.html".
  echo Please run "npm install" and "npm run build" first.
  pause
  exit /b 1
)

where node >nul 2>&1
if %ERRORLEVEL% EQU 0 (
  node "%SCRIPT_DIR%launcher\serve.mjs"
  exit /b %ERRORLEVEL%
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT_DIR%launcher\server.ps1"
exit /b %ERRORLEVEL%
