# Mock Environment & Dev Authentication Guide — `g4x-frontend-lab`

## 1. Local Startup & Development Login

```bash
cd "D:\g4x lab\g4x-frontend-lab"
npm ci
npm run dev
```

- **Local Access URL**: `http://localhost:5173/`
- **Development Login URL**: `http://localhost:5173/dev/login` (dev mock mode only)
- **Quick Owner Login**: Click **`⚡ Quick Owner Login`** on `/dev/login` or **`⚡ Quick Owner`** in the floating `DevToolbar`.

When starting in mock mode (`VITE_APP_MODE=mock`) with no active simulated session, public pages (`/`, `/rules`, `/privacy`) load immediately, while requesting any protected route (such as `/dashboard`, `/wallet`, or `/owner/finance`) redirects to `/dev/login?redirect=<requested-route>`. After selecting an authorized role, you are automatically returned to the requested route (or that role's default dashboard if the role lacks permission). Simulated sessions persist in development-only `localStorage` across browser refreshes.

## 2. Architecture & Production Isolation Mechanism

Environment configuration lives in `src/config/env.ts` and `vite.config.mts`:

- **Compile-Time Exclusion (`__G4X_IS_PROD__`)**: During `npm run build` (`vite build`), `vite.config.mts` injects `__G4X_IS_PROD__ = true`. Every reference to `DevLoginPage`, `DevToolbar`, `devRouteCatalog`, `mockManager`, `mockProfiles`, and `mockData` sits inside `if (!__G4X_IS_PROD__)` guards so Vite/Rolldown tree-shakes them completely out of `dist/`.
- **Mock Mode (`VITE_APP_MODE=mock`)**: Active only in local `vite dev` (`!isProdCompileTime()`). `apiRequest()` dynamically loads `handleMockRequest()` from `src/mock/mockManager.ts`, requiring zero backend, database, Prisma, or Discord credentials.
- **Integrated Mode (`VITE_APP_MODE=integrated`)**: Connects strictly to `VITE_API_BASE_URL` or the local `/api` dev proxy (`http://localhost:3000`). Mock authentication, `/dev/login`, and fallback mock data are completely disabled.
- **Hardened Against Tampering**: Neither URL query parameters nor `localStorage` keys (`g4x_mock_enabled`, `g4x_mock_role`) can activate simulated authentication in integrated or production builds.

## 3. Available Simulated Roles & Custom Builder (`src/mock/mockProfiles.ts`)

| Key | Assigned Roles | Intended Preview Scope |
|---|---|---|
| `owner` | `owner`, `admin`, `manager`, `management`, `staff`, `booster`, `pilot`, `advertiser`, `exchanger` | Full executive access (Owner Portal, Finance Center, Site Treasury, Exchange Management) |
| `admin` | `admin`, `manager`, `staff` | Admin Hub, Users, Wallets, KYC Review (Owner Treasury & Owner Portal locked) |
| `management` | `management`, `manager`, `staff` | Management Portal, Order Workspace, Applications, KYC Review |
| `staff` | `staff` | Staff Operations, Proof verification, read-only Orders (403 on KYC/Admin/Owner) |
| `booster` | `booster`, `pilot` | Dashboard, Booster Hub, Withdraw, Wallet (deposits locked; 403 on Discord Commands) |
| `advertiser` | `advertiser` | Advertiser Portal, Order creation, Wallet deposits & crypto invoices |
| `exchanger` | `exchanger` | Exchange Overview, Trading Dashboard, Buy Orders, P2P Escrow |
| `booster_advertiser` | `booster`, `pilot`, `advertiser` | Multi-role partner (Booster + Advertiser; deposits unlocked) |
| `booster_exchanger` | `booster`, `exchanger` | Multi-role partner (Booster + Exchanger) |
| `staff_booster` | `staff`, `booster` | Multi-role (Staff + Booster; blocked from Management/Admin/KYC) |
| `member` | `member` | Regular authenticated user (tests Wallet `Access Denied` and role gates) |
| `custom` | User-selected subset from `ALL_APP_ROLE_OPTIONS` | Custom multi-role combinations with derived permissions |
| `guest` | `null` (unauthenticated) | Public pages only; triggers redirect to `/dev/login` on protected routes |

Original authorization guards (`hasRole`, `hasPermission`, Owner-only `SiteTreasuryCards`, KYC Review `owner`/`admin`/`manager`, `WALLET_ROLES`, and identity-scoped request trackers) are preserved intact and never bypassed.

## 4. Floating DevToolbar Instructions (`src/components/common/DevToolbar.tsx`)

Available on every route in dev mode (bottom-right pill by default). Press **`Alt+Shift+D`** or click **Hide** to collapse into a compact `36x36` reopen icon; click **⌖ Move** to cycle corners (`bottom-right`, `bottom-left`, `top-left`, `top-right`).

- **Roles & Custom Tab**: Switch between all 12 presets or compose custom roles (`Apply`) without restarting Vite. Clears CSRF cache and refreshes auth/identity-scoped state immediately. Also includes **⚡ Quick Owner**, **🔑 `/dev/login`**, **📊 Dashboard**, and **Logout**.
- **Pages Tab (Quick Page Navigator)**: Search by path/label/role or filter across 15 categories (`Public`, `Dashboard`, `Orders`, `Wallet`, `Withdraw`, `Profile`, `Settings`, `Advertiser`, `Exchange`, `Staff`, `Management`, `KYC`, `Admin`, `Owner`, `Finance`). Restricted routes display a `🔒` indicator and prompt to either **Switch to Recommended Role & Open** or **Open Anyway (Test Guard)**.
- **Scenarios Tab**:
  - `default` — Normal populated realistic fixtures
  - `empty` — Empty lists & zero counts
  - `loading` — 2.2s abort-aware latency simulation
  - `error` — HTTP 500 error responses
  - `forbidden` — HTTP 403 permission denied responses
  - `unauthenticated` — HTTP 401 session expiration simulation
  - `kyc_pending` / `kyc_approved` / `kyc_rejected` — KYC workflow states across `/profile/kyc`, `/profile`, and Exchange eligibility
  - `wallet_zero` / `wallet_populated` — Zero (`$0.00`) vs. high-balance (`$4,850.00`) wallet states

## 5. Session & State Reset Instructions

- **Reset Mock Data** (DevToolbar footer): Restores `mockStore` (orders, deposits, withdrawals, financial accounts, transfers, KYC decisions, profile edits) to initial fixtures and switches scenario back to `default`.
- **Reset Session** (DevToolbar footer): Clears `g4x_mock_enabled`, `g4x_mock_role`, `g4x_mock_scenario`, and `g4x_mock_custom_roles` from `localStorage`, resets `mockStore`, and reloads the page (returning to fresh `guest` state).
- **Logout**: Switches active simulated session to `guest` immediately.

## 6. Known Limitations

- Integrated mode E2E authentication and live Discord OAuth remain unexecuted without a running backend/database (`NOT RUN`).
- `Number(...).toLocaleString()` calls without explicit `'en-US'` render localized numerals (e.g., Persian digits on `fa-IR` Windows browsers) in components such as `SiteTreasuryCards` and `WithdrawalHistoryTable` (`scripts/en-us-locale-preload.cjs` normalizes Node regression runs).
- `vite build` emits a chunk-size warning (`>500 kB`) on the single main bundle pending future route-level code splitting.
