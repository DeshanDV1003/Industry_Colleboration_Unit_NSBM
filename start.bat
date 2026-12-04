@echo off
title NSBM Industry Collaboration Unit - Startup
cd /d "%~dp0"

echo.
echo  ==============================================================
echo    NSBM GREEN UNIVERSITY  ^|  Industry Collaboration Unit
echo  ==============================================================
echo.

:: 1. Dependencies (first run only)
if not exist "server\node_modules" (
  echo [1/4] Installing API dependencies...
  call npm install --prefix server --no-audit --no-fund
  if errorlevel 1 ( echo ERROR: npm install failed. & pause & exit /b 1 )
)
if not exist "web\node_modules" (
  echo [1/4] Installing web dependencies...
  call npm install --prefix web --no-audit --no-fund
  if errorlevel 1 ( echo ERROR: npm install failed. & pause & exit /b 1 )
)
if not exist "server\.env" (
  echo NODE_ENV=development> "server\.env"
  echo DATABASE_URL=postgresql://icu:icu-local-dev@localhost:5433/nsbm_icu?schema=public>> "server\.env"
)
echo [1/4] Dependencies ready.
echo.

:: 2. Local PostgreSQL (embedded, no install needed)
echo [2/4] Starting the development database on port 5433 ...
start "NSBM ICU Database" /min cmd /c "cd /d "%~dp0server" && npm run db:dev"
timeout /t 8 /nobreak >nul
echo.

:: 3. API (applies migrations and seeds demo data on start-up)
echo [3/4] Starting API on http://localhost:5300 ...
start "NSBM ICU API" /min cmd /c "cd /d "%~dp0server" && npm run dev"
timeout /t 5 /nobreak >nul
echo.

:: 4. Web client
echo [4/4] Starting web client on http://localhost:5301 ...
start "NSBM ICU Web" /min cmd /c "cd /d "%~dp0web" && npm run dev"
timeout /t 5 /nobreak >nul

start "" "http://localhost:5301"
echo.
echo  ==============================================================
echo    API      : http://localhost:5300
echo    Web      : http://localhost:5301
echo.
echo    Demo accounts (fictional data):
echo      Admin    : icu.head@nsbm.demo   /  Admin@123
echo      Lecturer : lecturer@nsbm.demo   /  Lecturer@123
echo      Student  : student@nsbm.demo    /  Student@123
echo      Industry : partner@nsbm.demo    /  Industry@123   (also partner2@, partner3@)
echo  ==============================================================
echo.
echo  To stop: close the "NSBM ICU Database", "NSBM ICU API" and "NSBM ICU Web" windows.
pause
