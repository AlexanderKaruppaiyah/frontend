@echo off
echo ====================================================
echo  UX Friction Analyzer - Frontend (Next.js)
echo ====================================================
cd /d %~dp0

echo [INFO] Installing npm dependencies...
npm install

echo.
echo [SUCCESS] Starting Next.js dev server on http://localhost:3000
echo.
npm run dev
