# Frontend Architecture — `g4x-frontend-lab`

## 1. Directory Structure

The workspace preserves a 1:1 mapping with `<original-repo>/frontend/src/` and `<original-repo>/frontend/public/` so future UI/UX patches can be reviewed and merged cleanly via Git diff without structural drift:

```text
g4x-frontend-lab/
├── src/
│   ├── App.tsx                     # Authoritative route table, guards, and dev-only DevToolbar mount
│   ├── main.tsx                    # React 18 root bootstrap & CSS cascade (tokens -> global -> components)
│   ├── vite-env.d.ts               # Vite & VITE_* environment variable types
│   ├── config/
│   │   └── env.ts                  # Centralized Mock vs Integrated vs Production mode separation
│   ├── hooks/
│   │   └── useAuth.tsx             # Session context, RBAC (hasRole / hasPermission), mock event wiring
│   ├── layouts/ -> components/layout/
│   │   ├── PublicLayout.tsx        # Public landing/rules/privacy shell
│   │   ├── DashboardLayout.tsx     # Authenticated portal shell (auth gate + redesigned sidebar/header)
│   │   ├── Header.tsx              # Glassmorphic top nav + role-filtered Portals dropdown
│   │   └── Footer.tsx              # Glassmorphic footer
│   ├── pages/                      # Top-level route views (Public, Member, Operations, Admin, Owner)
│   ├── components/
│   │   ├── brand/                  # Logo (supports mascot docking on LandingPage)
│   │   ├── common/                 # RouteErrorBoundary, dev-only DevToolbar
│   │   ├── ui/                     # Button, Card, GlowCrackButton, LoadingState, ErrorState, StatCard
│   │   ├── landing/                # GameServiceCard, PartnerRoleCard
│   │   ├── dashboard/              # Redesigned Dashboard widgets + dashboard/layout/*
│   │   ├── wallet/                 # Legacy & shared wallet modals (WithdrawModal) + wallet/redesign/*
│   │   ├── withdraw/               # Withdrawal cards, quote flow, history, Owner-only SiteTreasuryCards
│   │   ├── advertiser/             # Advertiser profile, rank, wallet, create order, crypto deposit, change requests
│   │   ├── orders/                 # OrderManagementWorkspace, OrderDetailsWorkspace, BoostSpecs, DynamicForm
│   │   ├── exchange/               # Exchange marketplace components
│   │   ├── exchanger/              # Exchanger components
│   │   ├── profile/                # RaiderIO character roster & profile components
│   │   ├── admin/                  # Admin portal modules, UserManagement, FinancialManagement, ExchangeOperations
│   │   └── owner/                  # ExchangeManagementWorkspace & owner/finance/* (Owner Finance Center)
│   ├── services/                   # Typed API clients preserving exact production endpoints & payloads
│   ├── types/                      # Authoritative TypeScript contracts
│   ├── utils/                      # State guards (treasuryStateGuard, financeCenterStateGuard), parsers, formatters
│   ├── styles/                     # tokens.css, global.css, components.css
│   └── mock/                       # Development-only mock transport (mockManager, mockProfiles, mockData, initialPolicy)
├── public/                         # Brand logos, mascot HD, game covers, role art, rules art, favicons
├── scripts/                        # Adapted frontend regression & security verification scripts
├── tests/                          # Lab-specific frontend unit/integration tests
├── docs/                           # Architecture, routes, API contracts, mock env, design system, integration guide
├── vite.config.ts                  # Standalone Vite config (localhost:5173, proxy enabled only in integrated mode)
├── tsconfig.json                   # Strict TypeScript config for React + Vite
├── package.json                    # Isolated frontend-only dependencies
├── run-frontend.bat                # One-click Windows local mock dev launcher
└── AGENTS.md                       # Permanent engineering & security rules for future tasks
```

## 2. Layer Separation & Boundaries

- **Pages (`src/pages/`)**: Orchestrate route-level state, role guards, loading/error states, and layout composition. Pages must not hardcode mock data or import `mockData.ts` directly.
- **Services (`src/services/`)**: Typed wrappers around `apiRequest()`. All HTTP requests flow through `src/services/api.ts`.
- **Transport Adapter (`src/services/api.ts` + `src/config/env.ts`)**:
  - In **Mock Mode** (`VITE_APP_MODE=mock` and `!import.meta.env.PROD`), `apiRequest()` delegates to `handleMockRequest()` in `src/mock/mockManager.ts`.
  - In **Integrated Mode** (`VITE_APP_MODE=integrated`), `apiRequest()` executes real `fetch()` calls with `credentials: 'include'` and CSRF injection (`x-csrf-token`) against `VITE_API_BASE_URL` or the Vite dev proxy.
  - In **Production Builds** (`import.meta.env.PROD=true`), mock mode and `DevToolbar` are unconditionally disabled at compile/runtime guard level.
- **Security & State Isolation (`src/utils/`)**:
  - `TreasuryRequestTracker` binds withdrawal overview responses to the initiating `userId` and `isOwner` snapshot and discards aborted/stale responses.
  - `FinanceRequestTracker` and `resolveIdentityScopedFinanceState` prevent stale Owner Finance Center data from leaking across identity changes or role revocations.
