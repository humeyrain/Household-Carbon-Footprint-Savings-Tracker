@echo off
setlocal
cd /d "%~dp0"
set "DOTENV_CONFIG_PATH=%CD%\backend\.env"
if not exist "%DOTENV_CONFIG_PATH%" set "DOTENV_CONFIG_PATH=%USERPROFILE%\Projects\Household-Carbon-Footprint-Savings-Tracker\backend\.env"
if not exist "%DOTENV_CONFIG_PATH%" (
  echo backend\.env bulunamadi. README.md dosyasindaki kurulum adimlarini izleyin.
  goto failed
)
echo Kullanilan ayarlar: "%DOTENV_CONFIG_PATH%"
where npm.cmd >nul 2>&1 || goto failed
set "NODE_ENV=development"
set "CARBON_INTEGRATION_TEST="
set "CARBON_LIVE_WEATHER="
cd /d "%~dp0backend"
if not exist "node_modules\.bin\tsx.cmd" (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
cd /d "%~dp0frontend"
if not exist "node_modules\.bin\vite.cmd" (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
cd /d "%~dp0backend"
node -r dotenv/config -e "if(process.env.DB_NAME!=='carbon_tracker'||Number(process.env.PORT||3000)!==3000)throw Error('DB_NAME veya PORT hatali');"
if errorlevel 1 goto failed
powershell.exe -NoProfile -Command "if (Get-NetTCPConnection -State Listen -LocalPort 3000,5173 -ErrorAction SilentlyContinue) { exit 1 }; exit 0"
if errorlevel 1 (
  echo Once eski backend ve frontend terminallerini Ctrl+C ile durdurun.
  goto failed
)
start "Carbon Tracker API" cmd.exe /k npm.cmd run dev
powershell.exe -NoProfile -Command "for ($i=0; $i -lt 25; $i++) { try { if ((Invoke-RestMethod -Uri 'http://127.0.0.1:3000/api/health/ready' -TimeoutSec 2).data.status -eq 'READY') { exit 0 } } catch {} Start-Sleep -Seconds 1 }; exit 1"
if errorlevel 1 (
  echo API hazir degil. PostgreSQL ve API penceresini kontrol edin.
  goto failed
)
cd /d "%~dp0frontend"
set "DOTENV_CONFIG_PATH="
call npm.cmd run dev -- --open
exit /b %errorlevel%
:failed
echo Baslatilamadi. README.md dosyasini inceleyin.
pause
exit /b 1
