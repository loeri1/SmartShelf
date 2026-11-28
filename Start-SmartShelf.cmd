@echo off
cd /d "%~dp0"
if exist "%~dp0tmp\node.exe" (
  "%~dp0tmp\node.exe" "%~dp0scripts\start.cjs"
) else (
  node "%~dp0scripts\start.cjs"
)
pause
