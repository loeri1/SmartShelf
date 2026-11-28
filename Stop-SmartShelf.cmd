@echo off
cd /d "%~dp0"
if exist "%~dp0tmp\node.exe" (
  "%~dp0tmp\node.exe" "%~dp0scripts\stop.cjs"
) else (
  node "%~dp0scripts\stop.cjs"
)
pause
