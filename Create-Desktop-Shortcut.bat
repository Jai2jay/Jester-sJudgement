@echo off
title Create Joker's Wild Memory Shortcut
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0launcher\create-shortcut.ps1"
echo.
echo Done! You can now launch the game with the custom Joker's Wild Memory icon.
pause
