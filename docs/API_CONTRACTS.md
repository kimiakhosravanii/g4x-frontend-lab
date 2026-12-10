# API Contracts — `g4x-frontend-lab`

All API calls pass through `apiRequest()` (`src/services/api.ts`) using HttpOnly session cookies (`credentials: 'include'`) and CSRF tokens (`GET /api/csrf-token` -> `x-csrf-token` header on `POST`/`PUT`/`PATCH`/`DELETE`).

In Mock Mode (`VITE_APP_MODE=mock`), `apiRequest()` routes to `handleMockRequest()` (`src/mock/mockManager.ts`), preserving identical method, path, query, payload, and TypeScript response contracts.

## 1. Authentication & Public Catalog
- `GET /api/me` -> `User` (401 when unauthenticated)
- `GET /api/csrf-token` -> `{ csrfToken: string }`
- `POST /api/auth/logout` -> `{ success: boolean }`
- `GET /api/public/games` -> `{ success: boolean; games: Game[]; config: PublicConfig }` (`src/services/auth.ts`, `src/types/games.ts`)
- `GET /api/public/rules` -> `{ success: boolean; policy: PolicyVersion }` (`src/services/policy.ts`)
- `GET /api/public/config` -> `PublicConfig`

## 2. Dashboard (`src/services/dashboard.ts`, `src/types/dashboard.ts`)
- `GET /api/dashboard/overview` -> `DashboardOverviewResponse`
- `GET /api/dashboard/earnings-chart?range=7d|30d|90d|all` -> `EarningsOverviewChartData`
- `GET /api/dashboard/orders/history?page&limit&status&gameSlug` -> `DashboardOrdersHistoryResponse`
- `GET /api/dashboard/transactions?page&limit` -> `DashboardTransactionsResponse`

## 3. Unified Wallet & Withdrawals (`src/services/wallet.ts`, `src/services/withdraw.ts`)
- `GET /api/wallet/overview` -> `WalletOverviewResponse` (`canDeposit`, `isBoosterOnly`, `isFrozen`, `frozenUsd`, `ratesAndPolicies`, `bankDetails`)
- `POST /api/wallet/quote/irt` -> `IrtQuoteResponse`
- `POST /api/wallet/receipts/upload` -> `ReceiptUploadResponse`
- `POST /api/wallet/deposits/irt` -> `SubmitIrtDepositResponse`
- `POST /api/wallet/deposits/intent` -> `CryptoDepositIntentResponse`
- `POST /api/wallet/deposits/intent/:id/cancel` -> `{ success: boolean; message: string }`
- `GET /api/wallet/deposits/history?page&limit` -> `DepositHistoryResponse`
- `GET /api/wallet/ledger?page&limit` -> `LedgerHistoryResponse`
- `POST /api/wallet/withdrawals` -> `SubmitWalletWithdrawalResponse`
- `GET /api/wallet/withdrawals?page&limit` -> `WalletWithdrawalHistoryResponse`
- `GET /api/withdrawals/overview` -> `WithdrawalOverviewResponse` (`siteTreasury` present ONLY for `owner`)
- `POST /api/withdrawals/quote` -> `WithdrawalQuoteResponse`
- `POST /api/withdrawals/confirm` -> `WithdrawalConfirmResponse`
- `POST /api/withdrawals/cancel` -> `{ success: boolean }`
- `GET /api/withdrawals/history?page&limit` -> `WithdrawalHistoryResponse`
- `POST /api/payout-preferences` -> `{ success: boolean }`
- `GET /api/owner/treasury` (Owner-only) & `POST /api/owner/treasury/adjust` (Owner-only)

## 4. Profile, Settings, KYC & Booster Hub (`src/services/profileSettings.ts`, `src/services/discordCommands.ts`)
- `GET / PUT /api/user/profile` -> `UserProfileResponse`
- `GET / PUT /api/user/settings` -> `UserSettingsResponse`
- `GET /api/booster/portal-data` -> `BoosterPortalDataResponse`
- `GET / POST /api/profile/kyc` -> `UserKycStatusResponse`
- `POST /characters/add`, `/characters/set-main`, `/characters/remove`
- `GET /api/discord-commands` -> `DiscordCommandsResponse` (403 for pure booster/member)

## 5. Advertiser (`src/services/advertiser.ts`, `src/types/advertiser.ts`)
- `GET /api/advertiser/portal-overview` -> `AdvertiserOverviewResponse`
- `GET /api/advertiser/orders` -> `AdvertiserOrdersResponse`
- `GET /api/advertiser/deposits` -> `{ success: boolean; deposits: DepositIntent[] }`
- `POST /api/advertiser/deposits/intent` -> `DepositIntentResponse`
- `POST /api/advertiser/deposits/:id/cancel` -> `{ success: boolean }`
- `POST /api/advertiser/withdrawals` -> `WithdrawalResponse`
- `POST /api/orders/create` -> `{ success: boolean; isFunded: boolean; order: any }`
- `POST /api/advertiser/orders/:id/change-request` -> `{ success: boolean }`

## 6. Exchange Marketplace (`src/services/exchangeMarketplace.ts`, `src/types/exchange.ts`)
- `GET /api/exchange/catalog`, `GET /api/exchange/eligibility`
- `GET /api/exchange/dashboard/buyer`, `GET /api/exchange/dashboard/seller`
- `GET / POST /api/exchange/orders`, `GET /api/exchange/orders/:id`, `POST /api/exchange/orders/:id/status`
- `GET / POST /api/exchange/orders/:orderId/offers`, `POST /api/exchange/orders/:orderId/offers/preview`
- `GET /api/exchange/my-buy-orders`, `GET /api/exchange/my-sell-offers`
- `GET /api/exchange/trades`, `GET /api/exchange/trades/:tradeId`, `POST /api/exchange/trades/:tradeId/pay/{wallet|nowpayments|bank-transfer}`, `confirm-delivery`, `proofs`, `disputes`, `cancel`
- `GET /api/exchange/transactions/:tradeId`

## 7. Operations, Staff, Management & KYC Review (`src/services/operations.ts`)
- `GET /api/staff/overview`, `GET /api/staff/pending-proofs`, `POST /api/staff/proofs/:id/review`, `GET /api/staff/disputes`
- `GET /api/management/overview`, `GET /api/management/orders`, `GET /api/management/orders/:id`, `POST /api/management/orders/create`, `publish`, `refresh-discord`, `assign`, `approve`, `status`, `operational`, `ensure-channel`
- `GET /api/management/applications`, `POST /api/management/applications/:id/review`
- `GET /api/management/kyc/applications`, `GET /api/management/kyc/applications/:id`, `POST /api/management/kyc/applications/:id/decision` (Owner/Admin/Manager only)

## 8. Admin & Owner Portals (`src/services/adminPortal.ts`, `adminWalletService.ts`, `ownerPortal.ts`, `ownerFinance*.ts`, `exchangeConfig.ts`)
- `GET /api/admin/overview`, `/api/admin/users*`, `/api/admin/deposits*`, `/api/admin/withdrawals*`, `/api/admin/games*`, `/api/admin/policy*`, `/api/admin/roles-matrix`, `/api/admin/audit-logs`
- `GET /api/admin/finance/wallets`, `POST /api/admin/finance/wallets/:id/{adjust|freeze}`
- `GET /api/admin/finance/deposits`, `POST /api/admin/finance/deposits/:id/{sync|confirm|cancel}`
- `GET /api/admin/order-change-requests`, `GET /api/admin/orders/:id/edit-data`, `PATCH /api/admin/orders/:id`
- `GET /api/admin/exchange/*`
- `GET /api/owner/overview`, `/api/owner/financial-config`, `/api/owner/wallets-ledgers`, `/api/owner/audit-logs`, `/api/owner/security-health`, `/api/owner/backups`, `/api/owner/feature-gates`
- `GET /api/owner/exchange/*` (Owner Exchange Management)
- `GET /api/owner/finance-center/{overview|accounts|exchange-rate|transactions|payments-summary|integrity}`, `POST /api/owner/finance-center/{accounts|transfers}`
