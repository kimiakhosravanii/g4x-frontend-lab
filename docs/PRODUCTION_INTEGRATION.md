# Production Integration Guide — `g4x-frontend-lab` -> `g4xcommunity-main`

This workspace is designed for controlled, patch-based transfer of verified frontend changes into the authoritative production repository (`g4xcommunity-main`) without modifying backend routes, Prisma schemas, or Discord bot services.

## 1. Directory & File Mapping

| `g4x-frontend-lab` Path | Target Path in Original Repo | Action |
|---|---|---|
| `src/pages/**` | `frontend/src/pages/**` | Transfer verified changes |
| `src/components/**` (excluding `common/DevToolbar.tsx`) | `frontend/src/components/**` | Transfer verified changes |
| `src/layouts` / `src/components/layout/**` | `frontend/src/components/layout/**` | Transfer verified changes |
| `src/styles/**` | `frontend/src/styles/**` | Transfer verified changes |
| `src/types/**` | `frontend/src/types/**` | Transfer only additive/compatible extensions (e.g. `Game.imageUrl`) |
| `src/services/**` | `frontend/src/services/**` | Keep production API paths intact; **omit** `mockManager` import if backend repo does not use mock mode |
| `src/hooks/useAuth.tsx` | `frontend/src/hooks/useAuth.tsx` | **Use original `useAuth.tsx` or ensure `isMockModeActive()` is false in prod** |
| `src/App.tsx`, `src/main.tsx` | `frontend/src/App.tsx`, `frontend/src/main.tsx` | Transfer verified routes; **omit** `DevToolbar` if not desired in monorepo |
| `public/**` | `frontend/public/**` | Copy all artwork, favicons, and `.webp` assets |
| `index.html` | `frontend/index.html` | Copy updated favicon links & body background |
| `package.json` (`lucide-react`) | Root `package.json` | Merge `"lucide-react": "^1.80.0"` into dependencies |

## 2. Files That Must NEVER Be Deployed to Production

- `src/mock/**` (`mockData.ts`, `mockManager.ts`, `mockProfiles.ts`, `devRouteCatalog.ts`, `initialPolicy.ts`, `dashboardData.ts` — unless `initialPolicy` is only used as fallback type/seed)
- `src/pages/DevLoginPage.tsx` and `src/components/common/DevToolbar.tsx`
- `.env*` local files, `run-frontend.bat`
- `scripts/test-lab-security.cjs`, `tests/**`, `docs/MOCK_ENVIRONMENT.md`

> Note: `vite.config.mts` injects `__G4X_IS_PROD__ = true` during `vite build`, stripping `DevLoginPage`, `DevToolbar`, `devRouteCatalog`, and `mockManager`/`mockProfiles`/`mockData` completely out of the built `dist/` bundle (verified by `test-lab-security.cjs`). Even so, exclude `src/mock/`, `DevLoginPage.tsx`, and `DevToolbar.tsx` when preparing production merge patches.

## 3. How to Validate & Build the Integrated Frontend

1. Apply frontend diff/patch to a clean branch of `g4xcommunity-main` (`frontend/src`, `frontend/public`, `frontend/index.html`, `package.json` dependency `lucide-react`).
2. Do **not** alter `src/` (backend), `prisma/`, or `vite.config.ts` production proxy/root unless coordinating a backend release.
3. Run inside the target repository:
   ```bash
   npm ci
   npm run build:frontend
   npm run test:native-admin:react
   npm run test:order-workspace
   npm run test:finance:frontend
   npm run test:exchange:frontend
   ```
4. Also test `g4x-frontend-lab` in integrated mode against a local staging backend (`VITE_APP_MODE=integrated VITE_API_BASE_URL=http://localhost:3000 npm run dev:integrated`).

## 4. Rollback Procedure

Because all changes are transferred via a scoped Git branch/commit touching only `frontend/` and `lucide-react` in `package.json`:

```bash
git revert <frontend-merge-commit-sha>
npm ci
npm run build:frontend
```

Backend, database migrations, and Discord bot state remain untouched and require no schema rollback.
