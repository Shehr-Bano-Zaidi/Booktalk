@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 or later first.
  pause
  exit /b 1
)
if not exist node_modules\express\package.json (
  call npm install
  if errorlevel 1 (
    echo Dependency installation failed. Check your internet connection.
    pause
    exit /b 1
  )
)
echo.
echo Open http://localhost:5000 in your browser once the server is ready.
echo Keep this window running.
call npm start
pause
