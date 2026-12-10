# Design System Reference — `g4x-frontend-lab`

Preserved from `references/previous-redesign` and merged with `references/original-main` workspace modal layout classes.

## 1. Stylesheets & Cascade Order (`src/main.tsx`)

1. `src/styles/tokens.css` — Color palette, glassmorphic surfaces, typography, radii, shadows, transitions.
2. `src/styles/global.css` — Dark color scheme, signature gradient background (`#000000 17% -> #440e62 57% -> #ffaa00 90%`), form controls, focus-visible ring, reduced-motion support, and studio/workspace modal system (`.studio-modal-card-lg/xl/workspace`, `.order-workspace-grid`).
3. `src/styles/components.css` — Shared buttons, cards, badges, tables, landing hero/mascot animations, rules cards, dashboard & wallet redesign utility classes.

## 2. Core Tokens (`src/styles/tokens.css`)

- **Canvas & Surfaces**:
  - Background Gradient: `linear-gradient(90deg, #000000 17%, #440e62 57%, #ffaa00 90%)` (`background-attachment: fixed`)
  - Glass Surfaces: `--bg-surface: rgba(20, 21, 27, 0.65)`, `--bg-card: rgba(25, 26, 33, 0.65)`, `--bg-modal: rgba(25, 26, 33, 0.92)`
  - Explicit Tokens: `--g4x-bg: #0B0C10`, `--g4x-sidebar: #0E0F14`, `--g4x-surface: #14151B`, `--g4x-card: #191A21`, `--g4x-border: #292A33`
- **Brand Accents**:
  - Primary Gold: `--accent-gold: #D6A600` (hover `#E5B800`, `--accent-lime` & `--accent-yellow` aliased for compatibility)
  - Primary Purple: `--primary-purple: #7C3AED`
  - Semantic Status: `--g4x-success: #36C98F`, `--g4x-warning: #F5B942`, `--g4x-error: #F87171`, `--g4x-info: #38BDF8`
- **Typography**:
  - `--font-sans: 'Inter', system-ui, sans-serif`
  - `--font-display: 'Space Grotesk', 'Inter', system-ui, sans-serif`

## 3. Preserved Visual Component Groups

- **Landing & Branding**: `LandingPage`, `GameServiceCard`, `PartnerRoleCard`, `GlowCrackButton`, `Logo` (with home mascot docking), `Header`, `Footer`.
- **Dashboard Redesign**: `DashboardSidebar`, `DashboardHeader`, `NotificationPanel`, `ProfileDropdown`, `SidebarItem`, `WelcomeHero`, `KpiCard`, `OrderCard`, `ActiveOrdersSection`, `EarningsOverviewSection` (SVG Bezier area chart), `RecentActivitySection`, `PromotionalCard`, `OrderDetailsModal`, `QuickWithdrawModal`, `RewardsModal`.
- **Wallet Redesign**: `WalletHeaderBanner`, `WalletBalanceOverview`, `PaymentMethodSelector`, `DepositWizard`, `CardToCardDepositForm`, `CryptoDepositForm`, `BankTransferDepositForm`, `OtherMethodsDepositForm`, `DepositReviewStep`, `DepositSuccessView`, `TransactionHistorySection`, `NeedHelpBanner`.
- **Static Assets (`public/`)**: Brand logos (`g4x-logo.png`, `g4x-nav-logo.png`, `g4x-mascot-hd.png`), game `.webp` art (`public/assets/games/*`), role `.webp` art (`public/assets/roles/*`), rules `.webp` art (`public/assets/rules/*`), and favicons (`favicon.ico`, `favicon.png`, `favicon-gold-lines.png`).
