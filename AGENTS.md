# AGENTS.md — Permanent Rules for G4X Frontend Lab

This workspace (`g4x-frontend-lab`) is an **isolated frontend development environment** for the G4X Community platform. Every future UI/UX, component, or frontend engineering task executed in this repository MUST follow these rules without exception:

## 1. Preserve Existing Business Logic & API Contracts
- Do not break or alter production API request paths, HTTP methods, query parameters, request payloads, response structures, or TypeScript interfaces in `src/services/` and `src/types/`.
- Preserve existing financial precision, currency formatting, idempotency keys, request-generation tracking (`TreasuryRequestTracker`, `FinanceRequestTracker`), and `AbortController` cancellation.

## 2. Preserve Previous Visual Improvements
- Unless explicitly instructed by the task, preserve the existing visual identity:
  - Design tokens (`src/styles/tokens.css`, `src/styles/global.css`, `src/styles/components.css`)
  - Landing page (`LandingPage`, `GameServiceCard`, `PartnerRoleCard`, `GlowCrackButton`, mascot docking)
  - Dashboard redesign (`WelcomeHero`, `KpiCard`, `OrderCard`, `ActiveOrdersSection`, `EarningsOverviewSection`, `RecentActivitySection`, `PromotionalCard`, `OrderDetailsModal`, `QuickWithdrawModal`, `RewardsModal`, and `components/dashboard/layout/*`)
  - Wallet redesign (`components/wallet/redesign/*`)
  - Brand artwork, game cards, role artwork, rules artwork, and favicons under `public/`
- Do not introduce a new UI library, CSS framework, or design system unless explicitly requested.

## 3. Strict Isolation from Production
- Never connect to `g4x.online` or any production backend, database, or Discord bot.
- Never copy production credentials, `.env` files, real customer data, or real KYC documents into this workspace.
- Never modify `references/original-main/`, `references/previous-redesign/`, Prisma schemas, migrations, backend routes, or Discord bot files.

## 4. Security & Authorization Mechanisms
- Never weaken or bypass `hasRole`, `hasPermission`, route guards, `DashboardLayout` authentication checks, `WALLET_ROLES` checks, Owner-only Site Treasury restrictions, or KYC Review (`owner`/`admin`/`manager`) restrictions.
- Mock mode (`VITE_APP_MODE=mock`) and `DevToolbar` MUST remain strictly development-only (`!import.meta.env.PROD`) and MUST NEVER execute in production builds or integrated mode.
- Remember that frontend guards are UX protection only and never replace backend authorization.

## 5. Architecture & Dependency Discipline
- Keep `src/` organization aligned 1:1 with `<original-repo>/frontend/src/` so future patch-based integration remains low-risk.
- Do not migrate away from React 18, TypeScript, React Router, and Vite.
- Do not scatter `isMockModeActive()` conditionals across UI components; route mock data through `src/services/api.ts` and `src/mock/mockManager.ts`.

## 6. Minimal Changes, Verification & Transparent Reporting
- Keep changes minimal and strictly scoped to the assigned task.
- Always run `npm run typecheck`, `npm run build`, and `npm test` after modifications, and inspect rendered behavior across desktop and mobile viewports when changing UI.
- Report exact observed PASS/FAIL/BLOCKED/NOT RUN results transparently; never conceal incomplete work or unverified behavior.
