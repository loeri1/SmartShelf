@echo off
cd /d "%~dp0"
if exist "%~dp0tmp\node.exe" (
  "%~dp0tmp\node.exe" "%~dp0scripts\prepare-video.cjs"
) else (
  node "%~dp0scripts\prepare-video.cjs"
)
pause
