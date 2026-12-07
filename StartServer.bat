@echo off
setlocal

echo Starting backend server on port 5000...
echo.

REM Open a dedicated window so it keeps running
start "Printing Press Backend" cmd /k "cd /d "%~dp0backend" && npm run dev"

echo Started.
echo.
endlocal
