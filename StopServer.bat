@echo off
setlocal EnableExtensions EnableDelayedExpansion

set PORT=5000

echo Stopping server on port %PORT%...
echo.

for /f "tokens=5" %%a in ('netstat -ano ^| findstr /R /C:":%PORT% .*LISTENING"') do (
  set PID=%%a
)

if not defined PID (
  echo No process is listening on port %PORT%.
  echo.
  endlocal
  exit /b 0
)

echo Found PID !PID! listening on port %PORT%.
echo Attempting to stop...

taskkill /PID !PID! /T /F >nul 2>&1
if errorlevel 1 (
  echo Failed to stop PID !PID!.
  echo Try running this script as Administrator.
  echo.
  endlocal
  exit /b 1
)

echo Stopped.
echo.
endlocal
