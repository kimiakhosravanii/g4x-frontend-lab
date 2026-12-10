@echo off
echo ========================================================
echo    G4X Community - Isolated Frontend Development Lab
echo ========================================================
echo.
echo Starting Vite Frontend Server on http://localhost:5173/
echo Mode: MOCK (no backend, database, or Discord bot required)
echo Use the DevToolbar (bottom-right) to switch roles, routes, and scenarios.
echo.
if not exist node_modules (
  echo Installing dependencies with npm ci...
  call npm ci
)
start http://localhost:5173/
call npm run dev
pause
