@echo off
cd /d "%~dp0"
if exist "%~dp0tmp\node.exe" (
  "%~dp0tmp\node.exe" "%~dp0scripts\configure-postman.cjs"
) else (
  node "%~dp0scripts\configure-postman.cjs"
)
pause
