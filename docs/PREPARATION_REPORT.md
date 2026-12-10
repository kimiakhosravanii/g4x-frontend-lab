# TASK-000 Preparation Report — G4X Independent Frontend Lab

**Date**: 2026-12-10
**Workspace**: `D:\g4x lab\g4x-frontend-lab`
**Status**: **READY FOR INCREMENTAL UI/UX DEVELOPMENT** (Local Git baseline `frontend-lab-baseline-v1`)

---

## 1. Executive Summary

An isolated, backend-free React + TypeScript + Vite frontend development environment (`g4x-frontend-lab`) has been constructed and verified from the two provided reference archives without modifying either source archive (`references/original-main`, `references/previous-redesign`), `D:\g4x lab\g4xcommunity-main`, backend services, Prisma schemas/migrations, or the Discord bot.

Key achievements:
- Combined **all authoritative functional features, API contracts, security guards, and workspaces** from `original-main` with **all intentional UI/UX redesign components, styles, animations, and public brand/game/role/rules assets** from `previous-redesign`.
- Resolved **CRITICAL security regressions** present in `previous-redesign` (hardcoded `hasRole = () => true`, unguarded `owner` fallback, stripped `SiteTreasuryCards` / `WithdrawPage` owner guards, unauthenticated `DashboardLayout` bypass, unguarded `Header` Portals dropdown, stripped `/KYCreview` role guards, and unconditional `<DevToolbar />` in production builds).
- Restored **all missing original modules**: `KycReviewPage`, 5-section `OwnerFinanceCenter`, `ExchangeManagementWorkspace`, `ExchangeOperationsWorkspace`, `OrderDetailsWorkspace`, dynamic service forms, order change requests, advertiser deposit invoices, booster wallet controls, and in-wallet `WithdrawModal`.
- Established centralized **Mock Mode vs. Integrated Mode** isolation (`src/config/env.ts`), expanded `DevToolbar` (12 mock roles including Guest + multi-role combinations + Empty/Loading/Error/Forbidden scenarios + mock state reset), verified `npm ci`, `npm run typecheck`, `npm run build` (Vite `v8.4.2`), `npm run preview`, all **7 frontend regression/security test suites**, and live headless browser verification across key portals and 5 viewport sizes.

---

## 2. Workspace Isolation Structure

```text
D:\g4x lab\
├── references/
│   ├── original-main/            # Unmodified extraction of g4xcommunity-main (1).zip
│   └── previous-redesign/        # Unmodified extraction of g4xcommunity-project.zip
├── g4xcommunity-main/            # Pre-existing folder (untouched)
└── g4x-frontend-lab/             # Independent frontend Git repository
    ├── src/                      # Merged frontend source (functional baseline + redesigned UI + mock layer)
    ├── public/                   # Brand logos, mascot, game/role/rules artwork, favicons
    ├── docs/                     # 8 architecture, comparison, contract, and verification docs
    ├── scripts/                  # 7 frontend behavioral/security test suites + runner + locale preload
    ├── tests/                    # Test documentation
    ├── package.json              # React 18.3.1, React Router 7.18.5, Vite 8, TypeScript 5.3.3, lucide-react
    ├── package-lock.json
    ├── vite.config.mts           # Localhost:5173 binding + conditional /api proxy (integrated mode only)
    ├── tsconfig.json
    ├── index.html
    ├── .env.example
    ├── .gitignore
    ├── AGENTS.md                 # Permanent frontend workspace governance rules
    ├── README.md
    └── run-frontend.bat          # Windows quick-start launcher (Mock mode)
```

---

## 3. Source Comparison & Resolution Summary

Detailed file-by-file decisions are recorded in `docs/SOURCE_COMPARISON.md`. Across CRLF/LF-normalized sources (excluding `node_modules` and `dist`):
- **404** identical files
- **81** files only in `original-main` (including 55 frontend source files, 3 finance docs, 11 regression scripts, 6 backend suites)
- **90** files only in `previous-redesign` (including 37 redesigned UI/mock files, 31 public assets/favicons, standalone frontend `package.json`, `vite.config.ts`, `run-frontend.bat`)
- **83** modified files (including 63 frontend files)

Pre-existing baseline TypeScript issues in `original-main` (`ExchangeOperationsWorkspace.tsx` `bankReceiptUrl` fallback, `ExchangeTradeDetailPage.tsx` `'ADDITIONAL_PROOF_REQUESTED'` comparison) and `previous-redesign` (`WelcomeHero.tsx` `SVGElement` `.style` narrowing) were resolved cleanly while keeping production API contracts intact.

---

## 4. Verification Matrix

| Check | Result | Scope & Exact Observations |
|---|---|---|
| `npm ci` | **PASS** | Installed 55 packages cleanly in 5s, 0 vulnerabilities (`package-lock.json` verified) |
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | 0 TypeScript errors after final edits |
| `npm run build` (`vite build`) | **PASS** | Built with Vite v8.4.2 (`✓ 2398 modules transformed`, `dist/index.html`, CSS `45.43 kB`, JS `2,093.61 kB`) in `1.07s`; `import.meta.env.PROD=true` forces `mockMode=false` & `enableDevToolbar=false` |
| `npm run preview` (`http://localhost:4173/`) | **PASS** | Served `dist/` cleanly with HTTP `200` |
| `scripts/test-lab-security.cjs` | **PASS** | `12/12` assertions passed (PROD/integrated isolation, no `g4x.online`, RBAC, Treasury, KYC, Discord Commands, `DashboardLayout`, `WalletPage`, `KycReviewPage`, `SiteTreasuryCards`) |
| `scripts/test-finance-frontend-behavior.cjs` | **PASS** | All assertions passed (note: expected stderr error test prints `[FinancialReports] Failed to fetch ... ERR_INVALID_URL` during simulated failure assertion) |
| `scripts/test-finance-accounts-frontend.cjs` | **PASS** | All behavioral assertions passed |
| `scripts/test-finance-transactions-frontend.cjs` | **PASS** | All behavioral assertions passed |
| `scripts/test-finance-final-frontend.cjs` | **PASS** | 4/4 suite groups passed |
| `scripts/test-exchange-frontend-behavior.cjs` | **PASS** | `20/20` tests passed |
| `scripts/test-native-admin.cjs` | **PASS** | `12/12` React migration checks passed |
| Vite Dev Server (`http://localhost:5173/`) | **PASS** | Verified live HTTP + HMR serving in mock mode |
| Browser: Public pages (`/`, `/rules`, `/privacy`) & assets | **PASS** | HTTP 200, 0 console/page errors, mascot/game/role/favicon assets loaded (HTTP 200) |
| Browser: `/dashboard` + live DevToolbar scenario switching | **PASS** | Owner KPIs/charts/orders/activity rendered; `Empty`, `API Error (500)`, and `Default` + `Reset Mock Data` updated live without reload |
| Browser: `/wallet` redesign + Crypto Deposit flow | **PASS** | Wizard submitted mock crypto deposit (`CRYPTO-2171`), Ledger updated, Withdrawal table formatted cleanly, `Booster` deposit lock & `Member` denial verified |
| Browser: `/withdraw` + Owner-only Site Treasury | **PASS** | Owner saw clean `$12,450.00`, `18,500.00 USDT`, `$1,250.00`, `#701`/`#702` formatting (zero `$$`/`USDT USDT`/`NaN`); `Admin` & `Booster` never saw Site Treasury |
| Browser: `/owner/finance` (incl. `Advanced Accounting`) | **PASS** | All 5 sections including `Advanced Accounting` financial reports, charts, and ledger rendered cleanly with 0 network/page errors |
| Browser: `/KYCreview` & `/exchange` / `/exchange/dashboard` | **PASS** | `Admin` allowed on `/KYCreview`, `Staff` denied (Restricted), `Exchanger`/`Owner` exchange dashboard rendered cleanly |
| Browser: Responsive Viewports (`1920`, `1440`, `1024`, `768`, `390`) | **PASS** | Zero page-level horizontal overflow on `/`, `/dashboard`, and `/wallet` |
| Browser: Remaining sub-routes (`/orders`, `/staff`, `/management`, `/admin` tabs, `/advertiser`, `/profile`, `/booster/settings`, `/discord-commands`) | **NOT RUN** | Covered by static TypeScript compilation, route inventory, and unit/behavioral suites (`test-native-admin`, `test-lab-security`), not individually clicked in browser |
| Integrated Mode E2E against live backend | **NOT RUN** | Out of scope for isolated TASK-000; requires running local/staging backend + database + Discord session |

---

## 5. Recorded Visual, Locale & Compatibility Notes (Future UI/UX Tasks)

These pre-existing issues were observed during verification and intentionally preserved rather than redesigned during TASK-000:
1. **Locale Numeral Formatting (`toLocaleString()` without explicit locale)**: On `fa-IR` Windows host environments, `Number(...).toLocaleString()` inside components such as `SiteTreasuryCards.tsx` and `WithdrawalHistoryTable.tsx` formats numbers using Persian digits (`۱٬۴۵۰٬۰۰۰٬۰۰۰`). For Node regression tests (`npm test`), `scripts/en-us-locale-preload.cjs` normalizes default formatting to `en-US`. Future UI tasks may explicitly specify `'en-US'` where Latin numerals are desired.
2. **Landing Header Brand Slot (`Logo.tsx`)**: On `/` at scroll top (`y=0`), `#header-logo-slot` intentionally appears blank (`40x40`) so the Hero mascot can dock into it on scroll, though visually it reads as an empty clickable space on dark background at `y=0`.
3. **Navbar Wrapping on Public Subpages**: On `/privacy` around `~862px` width and `/` at `1024x768` (`"Join Team"`), header navigation links wrap tightly against the user pill.
4. **Wide Table Overflow Wrapper on Mobile Wallet**: On `/wallet` at `1024px`, `768px`, and `390px`, `WithdrawalHistoryTable` (`~1095–1108px`) relies on horizontal scroll inside its wrapper.
5. **Text Contrast Over Gradient**: Some muted grey/gold subtitle strings over the `#ffaa00` right side of the canvas gradient have low contrast in `/`, `/dashboard`, and `/wallet`.
6. **Production Bundle Chunk Size**: `vite build` reports a `>500 kB` single main JS chunk warning (`2,093.61 kB`, `415.84 kB` gzip); route-level `React.lazy` code-splitting can be considered in a future optimization task.
7. **Windows `npm test` Console Warning**: `test-finance-frontend-behavior.cjs` intentionally exercises a failed fetch error state, printing `ERR_INVALID_URL` to stderr while all assertions pass.

---

## 6. Next Task Readiness

`g4x-frontend-lab` is clean, documented, typechecked, built, tested, browser-verified, and ready for incremental UI/UX redesign tasks under the rules in `AGENTS.md`.
