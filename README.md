# G4X Community — Isolated Frontend Development Lab

An isolated, backend-free React + TypeScript + Vite frontend workspace for developing, previewing, and verifying UI/UX improvements for the G4X Community platform before controlled patch integration into the production repository.

## Quick Start (Mock Mode)

```bash
npm ci
npm run dev
```

Open `http://localhost:5173/` in your browser (or run `run-frontend.bat` on Windows).
Use `http://localhost:5173/dev/login` or the floating `DevToolbar` (bottom-right, `Alt+Shift+D` to hide/show) to sign in with simulated roles, switch scenarios, or jump directly to any protected route.

No backend server, PostgreSQL/SQLite database, Prisma client, or Discord bot credentials are required in mock mode.

## Available Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start Vite dev server on `http://localhost:5173` in mock mode |
| `npm run dev:integrated` | Start Vite dev server in integrated mode (proxies `/api` to `VITE_API_BASE_URL` or `http://localhost:3000`) |
| `npm run typecheck` | Run `tsc --noEmit` across the frontend codebase |
| `npm run build` | Production-safe Vite build (`import.meta.env.PROD=true`, excludes DevToolbar and mock transport) |
| `npm run preview` | Preview the built `dist/` bundle locally on `http://localhost:4173` |
| `npm test` | Run frontend behavioral & security regression tests |
| `npm run test:security` | Run frontend lab isolation, RBAC, and mode-separation security checks |

## Documentation

- [Source Comparison](docs/SOURCE_COMPARISON.md)
- [Frontend Architecture](docs/FRONTEND_ARCHITECTURE.md)
- [Route Inventory](docs/ROUTE_INVENTORY.md)
- [API Contracts](docs/API_CONTRACTS.md)
- [Mock Environment](docs/MOCK_ENVIRONMENT.md)
- [Design System](docs/DESIGN_SYSTEM.md)
- [Production Integration Guide](docs/PRODUCTION_INTEGRATION.md)
- [Preparation Report](docs/PREPARATION_REPORT.md)
