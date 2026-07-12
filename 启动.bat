@echo off
chcp 65001 >nul
title Daily Stock Analysis Launcher
cd /d "%~dp0"

rem 优先使用项目自带 venv，缺失时回退到系统 python
if exist ".venv\Scripts\python.exe" (
    set "PY=.venv\Scripts\python.exe"
) else (
    set "PY=python"
)

%PY% "scripts\launch.py"
set "RC=%ERRORLEVEL%"

echo.
if "%RC%"=="0" (
    echo Service stopped. Press any key to close.
) else (
    echo Launch failed with exit code %RC%. Press any key to close.
)
pause >nul
exit /b %RC%
