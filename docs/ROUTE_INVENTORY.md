# Route & Page Inventory — `g4x-frontend-lab`

Authoritative mapping derived from `references/original-main/frontend/src/App.tsx` and route-level guards.

## 1. Public Routes (`<PublicLayout />`)

| Route | Component | Required Roles | Query Params / Dynamic Params | Notes |
|---|---|---|---|---|
| `/` | `LandingPage` | Public (Guest+) | Hash anchors `#services`, `#recruitment` | Redesigned hero with mascot docking, game cards, partner recruitment cards |
| `/rules` | `RulesPage` | Public (Guest+) | Section hashes `#general`, `#boosters`, `#advertisers`, `#exchangers`, `#financials`, `#kyc` | Redesigned rules CMS viewer with fallback `DEFAULT_PUBLIC_POLICY` |
| `/privacy` | `PrivacyPage` | Public (Guest+) | — | Privacy & data protection policy |
| `/dev/login` | `DevLoginPage` *(dev mock mode only)* | Public (excluded from prod build) | `?redirect=<encoded-path>` | Development role simulator login & redirect preservation |

## 2. Authenticated Member Routes (`<DashboardLayout />` — requires `status === 'authenticated' && user`)

| Route | Component | Required Roles | Query Params / Dynamic Params | Notes |
|---|---|---|---|---|
| `/dashboard` | `DashboardPage` | Any authenticated | — | Redesigned dashboard (Hero, 4 KPIs, SVG chart, Active Orders, Activity, Promo) |
| `/wallet` | `WalletPage` | `WALLET_ROLES` (`advertiser`, `exchanger`, `booster`, `pilot`, `staff`, `manager`, `management`, `admin`, `owner`) | — | Redesigned Wallet UI + `WALLET_ROLES` gate + Booster deposit lock + `WithdrawModal` |
| `/withdraw` | `WithdrawPage` | Authenticated (Site Treasury cards strictly `owner`-only) | — | Payout quotes, IBAN/USDT preferences, Owner-only `SiteTreasuryCards` with `TreasuryRequestTracker` |
| `/profile` | `ProfilePage` | Any authenticated | — | Profile settings, Discord linkage, WoW Raider.IO characters |
| `/profile/kyc` | `ProfileKycPage` | Any authenticated | — | Self-service KYC status & document upload |
| `/booster/settings` | `BoosterSettingsPage` | Any authenticated | — | Booster Hub (cleared games, queue, assignments, characters) |
| `/settings` | `BoosterSettingsPage` | Any authenticated | — | Alias for `/booster/settings` |
| `/discord-commands` | `DiscordCommandsPage` | `advertiser`, `exchanger`, `staff`, `manager`, `management`, `admin`, `owner` (403 for pure booster/member) | — | Role-filtered Discord bot command catalog |
| `/advertiser` | `AdvertiserPage` | `advertiser`, `admin`, `owner`, `staff`, `manager`, `management` | — | Advertiser profile, rank, wallet, create order, crypto deposit invoices, change requests |

## 3. Exchange Marketplace Routes (`<DashboardLayout />`)

| Route | Component | Required Roles | Query Params / Dynamic Params | Notes |
|---|---|---|---|---|
| `/exchange` | `ExchangeOverviewPage` | Authenticated | — | Marketplace overview, eligibility status, public buy-order book |
| `/exchange/dashboard` | `ExchangeTradingDashboardPage` | Authenticated (Buy Order creation requires `exchanger`/privileged role) | `?tab=...` | Buyer & Seller dashboards, active trades, sell offers |
| `/exchange/orders/:id` | `ExchangeBuyOrderDetailPage` | Authenticated | `:id` (mock: `order-ex-101`) | Buy order details & submit sell offer |
| `/exchange/trades/:tradeId` | `ExchangeTradeDetailPage` | Authenticated (Trade participant or Staff/Admin/Owner) | `:tradeId` (mock: `TRD-501`) | Trade checkout (Wallet / NOWPayments / Bank), delivery proof, disputes |
| `/exchange/transactions/:tradeId` | `ExchangeTransactionDetailsPage` | Authenticated | `:tradeId` (mock: `TRD-501`) | Detailed transaction receipt & settlement timeline |
| `/exchanger`, `/exchanger-portal`, `/exchange-portal`, `/gold-exchange` | `<Navigate to="/exchange/dashboard" replace />` | Authenticated | — | Preserved legacy redirects |

## 4. Operations, Staff, Management & KYC Routes (`<DashboardLayout />`)

| Route | Component | Required Roles | Query Params / Dynamic Params | Notes |
|---|---|---|---|---|
| `/orders` | `ManagementPage` (`defaultTab="orders"`) | `manager`, `management`, `admin`, `owner` (and `staff` read-only via `/staff`) | `?tab=history` etc. | Order Management Workspace |
| `/staff` | `StaffPage` | `staff`, `manager`, `management`, `admin`, `owner` | — | Staff proof verification, disputes, read-only order inspection |
| `/management` | `ManagementPage` | `manager`, `management`, `admin`, `owner` | `?tab=overview\|orders\|proofs\|disputes\|applications` | Operations Management Portal |
| `/management/orders` | `ManagementPage` (`defaultTab="orders"`) | `manager`, `management`, `admin`, `owner` | — | Direct orders tab |
| `/management/applications` | `ApplicationsWorkspace` | `manager`, `management`, `admin`, `owner` | — | Member application queue |
| `/KYCreview` | `KycReviewPage` | `owner`, `admin`, `manager` (and `management`) | — | Authoritative protected KYC Review portal |
| `/management/kyc` | `<Navigate to="/KYCreview" replace />` | Same as `/KYCreview` | — | Compatibility redirect to `/KYCreview` |

## 5. Admin & Owner Executive Routes (`<DashboardLayout />`)

| Route | Component | Required Roles | Query Params / Dynamic Params | Notes |
|---|---|---|---|---|
| `/admin` | `AdminPage` | `admin`, `manager`, `management`, `owner` | `?tab=overview\|orders\|users\|wallets\|deposits\|withdrawals\|applications\|exchange\|games\|discord\|rules` | Admin Operations Portal |
| `/admin/applications` | `ApplicationsWorkspace` | `admin`, `manager`, `management`, `owner` | — | Direct applications workspace |
| `/admin/games` | `GamesWorkspace` | `admin`, `manager`, `management`, `owner` | — | Game & service form schema registry |
| `/admin/discord` | `ChannelsWorkspace` | `admin`, `manager`, `management`, `owner` | — | Discord channel mappings & rules |
| `/admin/orders` | `AdminPage` (`defaultTab="orders"`) | `admin`, `manager`, `management`, `owner` | — | Direct admin orders tab |
| `/owner` | `OwnerPage` | `owner` | `?tab=overview\|exchange\|finance\|orders\|users\|deposits\|withdrawals\|applications\|games\|discord\|rules\|config\|ledgers\|audits\|security\|backups` | Owner Executive Portal |
| `/owner/exchange` | `OwnerPage` (`defaultTab="exchange"`) | `owner` | — | Exchange Management Workspace |
| `/owner/orders` | `OwnerPage` (`defaultTab="orders"`) | `owner` | — | Owner order workspace |
| `/owner/finance` | `OwnerPage` (`defaultTab="finance"`) | `owner` | `?section=overview\|accounts\|transactions\|payments\|advanced` & `?view=reports\|reconciliation\|integrity\|...` | Owner Finance Center (TASK-004) |
| `/owner/games` | `OwnerPage` (`defaultTab="games"`) | `owner` | — | Owner game registry |
| `/owner/discord` | `OwnerPage` (`defaultTab="discord"`) | `owner` | — | Owner Discord infrastructure |
| `/owner/users` | `OwnerPage` (`defaultTab="users"`) | `owner` | — | Owner user & role management |
| `/owner/website` | `OwnerPage` (`defaultTab="config"`) | `owner` | — | Owner website & financial config |

## 6. Legacy & Fallback Redirects

- `/legacy` and `/legacy/*` -> `<Navigate to="/" replace />`
- `*` -> `<Navigate to="/" replace />`
