@echo off
setlocal
cd /d "%~dp0"
title MCi Planlama Yonetimi - Yerel Pilot
if not exist ".env" (
  echo SQL baglanti ayarlari eksik. README.md dosyasina bakin.
  pause
  exit /b 1
)
if exist "%APPDATA%\npm\pnpm.cmd" (
  call "%APPDATA%\npm\pnpm.cmd" dev
) else (
  call pnpm dev
)
pause
