# Mock Environment Guide — `g4x-frontend-lab`

## 1. Architecture & Mode Isolation

Environment configuration lives in `src/config/env.ts`:

- **Mock Mode (`VITE_APP_MODE=mock`)**:
  - Active only during local Vite development (`!import.meta.env.PROD`).
  - Zero backend, database, Prisma, or Discord dependencies.
  - `apiRequest()` routes all API calls through `handleMockRequest()` in `src/mock/mockManager.ts`.
  - `DevToolbar` is mounted for interactive role, scenario, and route testing.
- **Integrated Mode (`VITE_APP_MODE=integrated`)**:
  - Connects to an explicit local/staging backend via `VITE_API_BASE_URL` or the Vite dev proxy (`http://localhost:3000`).
  - Mock transport and mock authentication are completely disabled.
  - Never falls back to mock financial or user data if the backend fails or returns 401.
- **Production Build (`npm run build`)**:
  - `import.meta.env.PROD` forces `appMode = 'integrated'` and `enableDevToolbar = false`.
  - `DevToolbar` is never rendered and `isMockModeActive()` unconditionally returns `false`.

## 2. Simulated Roles & Multi-Role Profiles (`src/mock/mockProfiles.ts`)

| Key | Roles | Purpose |
|---|---|---|
| `owner` | `owner`, `admin`, `manager`, `management`, `staff`, `booster`, `pilot`, `advertiser`, `exchanger` | Full executive access including Owner Finance Center, Site Treasury, Exchange Management |
| `admin` | `admin`, `manager`, `staff` | Admin Hub, User/Wallet controls, KYC Review; Owner Treasury remains locked |
| `management` | `management`, `manager`, `staff` | Management Portal, Order Management, Applications, KYC Review |
| `staff` | `staff` | Staff Operations, Proof verification, read-only Order inspection (403 on KYC/Admin/Owner) |
| `booster` | `booster`, `pilot` | Dashboard, Wallet (deposits locked), Withdraw, Booster Hub (403 on Discord Commands) |
| `advertiser` | `advertiser` | Advertiser Portal, Order creation, Wallet deposits, Crypto deposit invoices |
| `exchanger` | `exchanger` | Exchange Marketplace & Trading Dashboard, Wallet, Discord Commands |
| `booster_advertiser` | `booster`, `pilot`, `advertiser` | Multi-role partner (Booster + Advertiser with deposits unlocked) |
| `booster_exchanger` | `booster`, `exchanger` | Multi-role partner (Booster + Exchanger) |
| `staff_booster` | `staff`, `booster` | Multi-role (Staff + Booster; blocked from Management/Admin/KYC) |
| `member` | `member` | Basic authenticated member (tests Wallet `Access Denied`, Portal guards) |
| `guest` | `null` (unauthenticated) | Public pages only; tests `DashboardLayout` login gate |

## 3. Mock Scenarios (`DevToolbar` -> Scenario Pills)

- **`default`**: Stateful realistic fictional fixtures (mutations update in-memory store).
- **`empty`**: Returns empty arrays and zero balances to test empty states across Dashboard, Wallet, Orders, KYC, and Finance Center.
- **`loading`**: Adds a 2.2s abort-aware delay to every API call to inspect spinners, skeletons, and `AbortController` cancellation.
- **`error`**: Throws HTTP 500 on protected endpoints to verify `ErrorState` and retry flows.
- **`forbidden`**: Throws HTTP 403 on protected endpoints to verify permission-denied UI handling.

## 4. Resetting State

- **Reset Mock Data**: Restores `mockStore` back to deterministic initial fixtures without changing the active role.
- **Reset Session**: Clears `localStorage` mock keys, resets `mockStore`, and reloads the page.
