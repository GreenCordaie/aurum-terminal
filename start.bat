@echo off
echo [AURUM TERMINAL] Starting services...

:: 1. Start Docker services (if existing)
echo.
echo Launching Docker infrastructure...
docker-compose -f docker-compose.prod.yml up -d

:: 2. Check for Cloudflare Tunnel
echo.
echo Checking for Cloudflare Tunnel (cloudflared)...
where cloudflared >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [WARNING] cloudflared not found in PATH.
    echo Please install it to get a public URL: https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/install-run/
) else (
    echo.
    echo Launching background tunnel on port 80...
    start /B cloudflared tunnel --url http://localhost
)

:: 3. Open Telegram and Dashboard
echo.
echo Opening Management interfaces...
start https://web.telegram.org/
start http://localhost/

echo.
echo AURUM TERMINAL IS NOW RUNNING.
echo Logs are available via 'docker logs -f aurum-backend'
pause
