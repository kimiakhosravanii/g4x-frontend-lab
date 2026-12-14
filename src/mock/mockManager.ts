/**
 * mockManager.ts — Centralized Mock Transport & Stateful Scenario Controller
 *
 * Strictly active ONLY in development mock mode (VITE_APP_MODE=mock and !import.meta.env.PROD).
 * Never runs in production builds or integrated mode.
 */

import {
  getFrontendEnvConfig,
  isMockModeActive,
  setMockModeActive,
  EVENT_MOCK_STATUS_CHANGED,
  STORAGE_MOCK_ENABLED_KEY,
} from '../config/env';
import {
  MockRoleKey,
  getMockUser,
  MOCK_PROFILES,
  setCustomMockRoles,
} from './mockProfiles';
import { DEFAULT_PUBLIC_POLICY } from './initialPolicy';
import type { DepositIntent } from '../types/advertiser';
import type { WithdrawalHistoryItem } from '../types/withdraw';
import type { OrderItem } from '../types/operations';
import type { InternalTransferItem, FinancialAccountItem } from '../types/financialAccounts';
import type { DepositHistoryItem } from '../types/wallet';
import {
  mockPublicGames,
  mockPublicConfig,
  mockDashboardData,
  mockWalletData,
  mockWalletDeposits,
  mockWalletLedger,
  mockWithdrawData,
  mockWithdrawHistoryItems,
  mockAdminOverview,
  mockOwnerOverview,
  mockStaffOverview,
  mockManagementOverview,
  mockAdvertiserOverview,
  mockAdvertiserDeposits,
  mockAdvertiserOrders,
  mockUserProfileData,
  mockUserSettingsData,
  mockBoosterPortalData,
  mockUserKycStatus,
  mockKycApplications,
  mockKycDetailMap,
  mockOperationsOrders,
  buildMockOrderDiagnostics,
  mockFinancialAccounts,
  mockOwnerFinanceCenterOverview,
  mockUnifiedTransactions,
  mockPaymentsSummary,
  mockOwnerFinanceIntegrity,
  mockInternalTransfers,
  mockPlatformBalanceOverview,
  mockTomanAccountsOverview,
  mockDiscordCommands,
} from './mockData';

export { isMockModeActive, setMockModeActive, EVENT_MOCK_STATUS_CHANGED };

const STORAGE_MOCK_ROLE_KEY = 'g4x_mock_role';
const STORAGE_MOCK_SCENARIO_KEY = 'g4x_mock_scenario';

export type MockScenarioKey =
  | 'default'
  | 'empty'
  | 'loading'
  | 'error'
  | 'forbidden'
  | 'unauthenticated'
  | 'kyc_pending'
  | 'kyc_approved'
  | 'kyc_rejected'
  | 'wallet_zero'
  | 'wallet_populated';

const VALID_SCENARIOS: MockScenarioKey[] = [
  'default',
  'empty',
  'loading',
  'error',
  'forbidden',
  'unauthenticated',
  'kyc_pending',
  'kyc_approved',
  'kyc_rejected',
  'wallet_zero',
  'wallet_populated',
];

export const EVENT_MOCK_ROLE_CHANGED = 'g4x_mock_role_changed';
export const EVENT_MOCK_SCENARIO_CHANGED = 'g4x_mock_scenario_changed';
export const EVENT_MOCK_DATA_RESET = 'g4x_mock_data_reset';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function createInitialState() {
  return {
    deposits: clone(mockWalletDeposits),
    ledger: clone(mockWalletLedger),
    withdrawals: clone(mockWithdrawHistoryItems),
    advertiserDeposits: clone(mockAdvertiserDeposits),
    advertiserOrders: clone(mockAdvertiserOrders),
    operationsOrders: clone(mockOperationsOrders),
    kycApplications: clone(mockKycApplications),
    kycDetails: clone(mockKycDetailMap),
    financialAccounts: clone(mockFinancialAccounts),
    transactions: clone(mockUnifiedTransactions),
    transfers: clone(mockInternalTransfers),
    siteUsdt: 18500,
    siteIrt: 1450000000,
    policy: clone(DEFAULT_PUBLIC_POLICY),
    userSettings: clone(mockUserSettingsData.settings),
    profileOverride: {} as Record<string, any>,
    kycStatusOverride: null as 'verified' | 'pending' | 'rejected' | 'none' | null,
    nextId: 5000,
  };
}

let mockStore = createInitialState();

export function resetMockState(): void {
  mockStore = createInitialState();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENT_MOCK_DATA_RESET));
  }
}

export function getActiveMockRole(): MockRoleKey {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return 'guest';
  const role = localStorage.getItem(STORAGE_MOCK_ROLE_KEY) as MockRoleKey | null;
  if (!role) return 'guest';
  return MOCK_PROFILES[role] ? role : 'guest';
}

export function setActiveMockRole(role: MockRoleKey): void {
  const envCfg = getFrontendEnvConfig();
  if (envCfg.isProdBuild || envCfg.appMode !== 'mock') return;
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_MOCK_ROLE_KEY, role);
    window.dispatchEvent(new CustomEvent(EVENT_MOCK_ROLE_CHANGED, { detail: { role } }));
  }
}

export function setCustomMockSession(roles: string[]): void {
  const envCfg = getFrontendEnvConfig();
  if (envCfg.isProdBuild || envCfg.appMode !== 'mock') return;
  setCustomMockRoles(roles);
  setActiveMockRole('custom');
}

export function quickOwnerLogin(): void {
  setActiveMockScenario('default');
  setActiveMockRole('owner');
}

export function logoutMockSession(): void {
  setActiveMockRole('guest');
}

export function clearMockSessionStorage(): void {
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    localStorage.removeItem(STORAGE_MOCK_ENABLED_KEY);
    localStorage.removeItem(STORAGE_MOCK_ROLE_KEY);
    localStorage.removeItem(STORAGE_MOCK_SCENARIO_KEY);
    localStorage.removeItem('g4x_mock_custom_roles');
  }
  resetMockState();
}

export function getActiveMockScenario(): MockScenarioKey {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return 'default';
  const raw = (localStorage.getItem(STORAGE_MOCK_SCENARIO_KEY) as MockScenarioKey) || 'default';
  return VALID_SCENARIOS.includes(raw) ? raw : 'default';
}

export function setActiveMockScenario(scenario: MockScenarioKey): void {
  const envCfg = getFrontendEnvConfig();
  if (envCfg.isProdBuild || envCfg.appMode !== 'mock') return;
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_MOCK_SCENARIO_KEY, scenario);
    window.dispatchEvent(new CustomEvent(EVENT_MOCK_SCENARIO_CHANGED, { detail: { scenario } }));
  }
}

function makeHttpError(status: number, message: string): Error & { status: number } {
  const err = new Error(message) as Error & { status: number };
  err.status = status;
  return err;
}

function delayWithSignal(ms: number, signal?: AbortSignal | null): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      const abortErr = new Error('The operation was aborted.');
      abortErr.name = 'AbortError';
      reject(abortErr);
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      const abortErr = new Error('The operation was aborted.');
      abortErr.name = 'AbortError';
      reject(abortErr);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function parseJsonBody(options: RequestInit): Record<string, any> {
  if (!options.body || typeof options.body !== 'string') return {};
  try {
    return JSON.parse(options.body);
  } catch {
    return {};
  }
}

export async function handleMockRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  if (!isMockModeActive()) {
    throw makeHttpError(500, 'Mock transport invoked outside mock mode.');
  }

  const scenario = getActiveMockScenario();
  const delayMs = scenario === 'loading' ? 2200 : 30;
  await delayWithSignal(delayMs, options.signal);

  const [rawUrl, rawQuery = ''] = endpoint.split('?');
  const url = rawUrl;
  const queryParams = new URLSearchParams(rawQuery);
  const method = (options.method || 'GET').toUpperCase();
  const body = parseJsonBody(options);

  const activeRole = getActiveMockRole();
  const currentUser = scenario === 'unauthenticated' ? null : getMockUser(activeRole);
  const roles = (currentUser?.roles || []).map((r) => r.toLowerCase());
  const userHasRole = (...allowed: string[]) => allowed.some((r) => roles.includes(r.toLowerCase()));
  const isEmpty = scenario === 'empty';
  const isWalletZero = scenario === 'empty' || scenario === 'wallet_zero';
  const isWalletPopulated = scenario === 'wallet_populated';
  const effectiveKycStatus: 'verified' | 'pending' | 'rejected' | 'none' =
    scenario === 'kyc_pending'
      ? 'pending'
      : scenario === 'kyc_approved'
      ? 'verified'
      : scenario === 'kyc_rejected'
      ? 'rejected'
      : mockStore.kycStatusOverride || currentUser?.kycStatus || 'verified';
  const effectiveExchangeKyc =
    effectiveKycStatus === 'verified'
      ? 'APPROVED'
      : effectiveKycStatus === 'pending'
      ? 'PENDING_REVIEW'
      : effectiveKycStatus === 'rejected'
      ? 'REJECTED'
      : 'NOT_SUBMITTED';

  // 1. Auth & CSRF
  if (url === '/api/me') {
    if (!currentUser) {
      throw makeHttpError(401, 'Authentication required');
    }
    return clone(currentUser) as T;
  }

  if (url === '/api/csrf-token') {
    return { csrfToken: 'mock-csrf-token-g4x-lab' } as T;
  }

  if (url === '/api/auth/logout') {
    setActiveMockRole('guest');
    return { success: true } as T;
  }

  // 2. Public endpoints (available even when unauthenticated)
  if (url === '/api/public/games') {
    return {
      success: true,
      games: scenario === 'empty' ? [] : clone(mockPublicGames),
      config: clone(mockPublicConfig),
    } as T;
  }
  if (url === '/api/public/rules') {
    return {
      success: true,
      policy: clone(mockStore.policy),
      rules: {
        title: mockStore.policy.title,
        version: String(mockStore.policy.versionNumber),
        content: 'G4X Community Official Policy & Rules',
      },
    } as T;
  }
  if (url === '/api/public/config') {
    return clone(mockPublicConfig) as T;
  }

  // Simulated scenario overrides for non-public endpoints
  if (scenario === 'error') {
    throw makeHttpError(500, '[Mock Scenario: Error] Simulated backend service failure (500).');
  }
  if (scenario === 'forbidden') {
    throw makeHttpError(403, '[Mock Scenario: Forbidden] Simulated permission denied (403).');
  }

  // Require authentication for all private endpoints
  const isPublicExchangeRead =
    url === '/api/exchange/catalog' ||
    (url === '/api/exchange/orders' && method === 'GET') ||
    (url.startsWith('/api/exchange/orders/') && method === 'GET' && !url.includes('/offers'));

  if (!currentUser && !isPublicExchangeRead) {
    throw makeHttpError(401, 'Authentication required. Sign in or switch mock role in DevToolbar.');
  }

  // 3. Dashboard endpoints
  if (url === '/api/dashboard' || url === '/api/dashboard/overview') {
    const baseDash = clone(mockDashboardData);
    baseDash.profile = {
      ...baseDash.profile,
      discordId: currentUser!.discordId,
      username: currentUser!.username,
      displayName: currentUser!.displayName ?? null,
      roles: currentUser!.roles,
    };
    if (isEmpty) {
      return {
        ...baseDash,
        wallet: {
          ...baseDash.wallet,
          availableCents: 0,
          availableUsd: '$0.00',
          pendingWithdrawalsCents: 0,
          pendingWithdrawalsUsd: '$0.00',
          pendingWithdrawalsCount: 0,
          inActiveOrdersCents: 0,
          inActiveOrdersUsd: '$0.00',
          inActiveOrdersCount: 0,
          totalEarningsCents: 0,
          totalEarningsUsd: '$0.00',
        },
        activeOrders: [],
        orderEarningsBreakdown: [],
        counts: { activeOrdersCount: 0, completedOrdersCount: 0, totalTransactionsCount: 0 },
        earningsChart: {
          ...baseDash.earningsChart!,
          currentPeriodTotalCents: 0,
          currentPeriodTotalUsd: '$0.00',
          growthPercentage: '0%',
          growthDirection: 'neutral',
          points: [],
        },
      } as T;
    }
    if (isWalletZero) {
      baseDash.wallet = {
        ...baseDash.wallet,
        availableCents: 0,
        availableUsd: '$0.00',
        pendingWithdrawalsCents: 0,
        pendingWithdrawalsUsd: '$0.00',
        pendingWithdrawalsCount: 0,
        inActiveOrdersCents: 0,
        inActiveOrdersUsd: '$0.00',
        inActiveOrdersCount: 0,
        totalEarningsCents: 0,
        totalEarningsUsd: '$0.00',
      };
    } else if (isWalletPopulated) {
      baseDash.wallet = {
        ...baseDash.wallet,
        availableCents: 485000,
        availableUsd: '$4,850.00',
        pendingWithdrawalsCents: 42000,
        pendingWithdrawalsUsd: '$420.00',
        pendingWithdrawalsCount: 2,
        inActiveOrdersCents: 120000,
        inActiveOrdersUsd: '$1,200.00',
        inActiveOrdersCount: 3,
        totalEarningsCents: 1840000,
        totalEarningsUsd: '$18,400.00',
      };
    }
    return baseDash as T;
  }

  if (url.startsWith('/api/dashboard/earnings-chart') || url.startsWith('/api/dashboard/earnings')) {
    const range = (queryParams.get('range') || '30d').toLowerCase();
    if (scenario === 'empty') {
      return {
        success: true,
        range,
        periodLabel: range === '90d' ? 'Last 90 Days' : range === 'all' ? 'All Time' : 'Last 30 Days',
        currentPeriodTotalCents: 0,
        currentPeriodTotalUsd: '$0.00',
        previousPeriodTotalCents: 0,
        previousPeriodTotalUsd: '$0.00',
        growthPercentage: '0%',
        growthDirection: 'neutral',
        points: [],
      } as T;
    }
    return {
      success: true,
      ...clone(mockDashboardData.earningsChart),
      range,
      periodLabel: range === '90d' ? 'Last 90 Days' : range === 'all' ? 'All-Time Revenue' : 'Last 30 Days',
    } as T;
  }

  if (url.startsWith('/api/dashboard/orders/history')) {
    const list = scenario === 'empty' ? [] : mockDashboardData.activeOrders.map((o) => ({
      ...o,
      amountCents: o.payoutCents,
      amountUsd: o.payoutUsd,
      currency: 'USD',
      completedAt: '2026-11-17T18:00:00Z',
    }));
    return {
      success: true,
      orders: list,
      pagination: { page: 1, limit: 10, total: list.length, totalPages: 1 },
    } as T;
  }

  if (url.startsWith('/api/dashboard/transactions')) {
    const txs = scenario === 'empty' ? [] : clone(mockStore.ledger);
    return {
      success: true,
      transactions: txs,
      pagination: { page: 1, limit: 10, total: txs.length, totalPages: 1 },
    } as T;
  }

  // 4. Wallet endpoints
  if (url === '/api/wallet/overview') {
    const walletRoles = ['advertiser', 'exchanger', 'booster', 'pilot', 'staff', 'manager', 'management', 'admin', 'owner'];
    if (!userHasRole(...walletRoles)) {
      throw makeHttpError(403, 'Wallet access requires an authorized platform role.');
    }
    const canDeposit = userHasRole('advertiser', 'exchanger', 'staff', 'manager', 'management', 'admin', 'owner');
    const isBoosterOnly = !canDeposit && userHasRole('booster', 'pilot');
    const base = clone(mockWalletData);
    const walletPayload = isWalletZero
      ? { ...base.wallet, availableCents: 0, availableUsd: '$0.00', reservedCents: 0, reservedUsd: '$0.00', pendingEarningsCents: 0, pendingEarningsUsd: '$0.00', lifetimeEarnedCents: 0, lifetimeEarnedUsd: '$0.00' }
      : isWalletPopulated
      ? { ...base.wallet, availableCents: 485000, availableUsd: '$4,850.00', reservedCents: 35000, reservedUsd: '$350.00', pendingEarningsCents: 120000, pendingEarningsUsd: '$1,200.00', lifetimeEarnedCents: 1840000, lifetimeEarnedUsd: '$18,400.00' }
      : base.wallet;
    return {
      ...base,
      user: {
        discordId: currentUser!.discordId,
        username: currentUser!.username,
        roles: currentUser!.roles,
        isOwner: userHasRole('owner'),
        canDeposit,
        isBoosterOnly,
      },
      wallet: walletPayload,
    } as T;
  }

  if (url.startsWith('/api/wallet/quote/irt')) {
    const amountCents = Number(body.amountCents || queryParams.get('amountCents') || 50000);
    const rate = 112000;
    const baseIrt = Math.round((amountCents / 100) * rate);
    const feeIrt = Math.round(baseIrt * 0.015);
    return {
      success: true,
      quote: {
        targetUsdCents: amountCents,
        adminUsdIrtRate: rate,
        incomingIrtFeeRate: 0.015,
        baseIrtAmount: baseIrt,
        feeIrtAmount: feeIrt,
        totalIrtAmount: baseIrt + feeIrt,
        effectiveRate: rate,
        quoteTtlSeconds: 900,
        quoteExpiresAt: new Date(Date.now() + 15 * 60000).toISOString(),
        quoteHash: 'mock-quote-hash',
      },
    } as T;
  }

  if (url === '/api/wallet/receipts/upload') {
    return { success: true, receiptUrl: '/assets/rules/rule5-wallet.webp' } as T;
  }

  if (url === '/api/wallet/deposits' && method === 'GET') {
    const page = Math.max(1, Number(queryParams.get('page') || 1));
    const limit = Math.max(1, Number(queryParams.get('limit') || 10));
    const deposits = scenario === 'empty' ? [] : clone(mockStore.deposits);
    return {
      success: true,
      deposits: deposits.slice((page - 1) * limit, page * limit),
      total: deposits.length,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(deposits.length / limit)),
    } as T;
  }

  if ((url === '/api/wallet/deposits/irt' || url === '/api/wallet/deposits') && method === 'POST') {
    const id = ++mockStore.nextId;
    const depositRef = `DEP-${id}`;
    const targetUsdCents = Number(body.targetUsdCents || body.amountCents || 5000);
    const totalIrt = Number(body.expectedTotalIrt || body.amountIrt || 5600000);
    const newDep: DepositHistoryItem = {
      id,
      fundingRef: depositRef,
      fundingMethod: 'MANUAL_CARD',
      submittedAmount: `${totalIrt.toLocaleString()} IRT`,
      submittedCurrency: 'IRT',
      exchangeRate: 112000,
      expectedUsdCents: targetUsdCents,
      expectedUsd: `$${(targetUsdCents / 100).toFixed(2)}`,
      verifiedAmountUsd: null,
      creditedAmountUsd: '$0.00',
      hasBackedCredit: false,
      date: new Date().toISOString(),
      status: 'PENDING_ADMIN_VERIFICATION',
      reviewOutcome: 'Pending review',
      evidenceRef: String(body.evidenceRef || `REF-${id}`),
      payerIdentifier: String(body.payerIdentifier || 'Card *0000'),
      receiptFileKey: body.receiptFileKey || null,
      verifiedAt: null,
      creditedAt: null,
    };
    mockStore.deposits.unshift(newDep);
    return {
      success: true,
      depositId: id,
      depositRef,
      fundingRequest: {
        id,
        fundingRef: depositRef,
        status: 'PENDING_ADMIN_VERIFICATION',
        targetUsdCents,
        externalCurrency: 'IRT',
        externalAmountUnits: String(totalIrt),
        createdAt: newDep.date,
      },
      status: 'PENDING_REVIEW',
      message: 'Mock deposit request queued for review.',
    } as T;
  }

  if (url === '/api/wallet/deposits/intent' && method === 'POST') {
    const id = ++mockStore.nextId;
    const amountUsd = Number(body.amountUsd || 50);
    const payCurrency = String(body.payCurrency || 'USDTTRC20');
    const intentRef = `DEP-INT-${id}`;
    const intent: DepositIntent = {
      id,
      intentRef,
      amountUsd,
      payCurrency,
      paymentId: `NP-MOCK-${id}`,
      invoiceUrl: `https://example.invalid/mock-nowpayments-invoice/${id}`,
      status: 'WAITING',
      createdAt: new Date().toISOString(),
      provider: 'NOWPayments (Mock)',
    };
    mockStore.advertiserDeposits.unshift(intent);
    mockStore.deposits.unshift({
      id,
      fundingRef: intentRef,
      fundingMethod: 'NOWPAYMENTS',
      submittedAmount: `$${amountUsd.toFixed(2)} ${payCurrency}`,
      submittedCurrency: payCurrency,
      exchangeRate: null,
      expectedUsdCents: Math.round(amountUsd * 100),
      expectedUsd: `$${amountUsd.toFixed(2)}`,
      verifiedAmountUsd: null,
      creditedAmountUsd: '$0.00',
      hasBackedCredit: false,
      date: intent.createdAt,
      status: 'PENDING_ADMIN_VERIFICATION',
      reviewOutcome: 'Waiting for NOWPayments confirmation',
      evidenceRef: intent.paymentId || null,
      payerIdentifier: `NOWPayments (${payCurrency})`,
      verifiedAt: null,
      creditedAt: null,
    });
    return {
      success: true,
      configured: true,
      invoiceUrl: intent.invoiceUrl,
      deposit: intent,
      instructions: {
        message: 'Simulated NOWPayments invoice created in mock mode.',
        invoiceUrl: intent.invoiceUrl,
        payCurrency: intent.payCurrency,
        amountUsd,
        provider: 'NOWPayments (Mock)',
      },
    } as T;
  }

  if (url.startsWith('/api/wallet/deposits/intent/') && url.endsWith('/cancel') && method === 'POST') {
    const id = Number(url.split('/')[5]);
    mockStore.advertiserDeposits = mockStore.advertiserDeposits.map((d) =>
      d.id === id ? { ...d, status: 'CANCELLED' } : d
    );
    mockStore.deposits = mockStore.deposits.map((d) =>
      d.id === id ? { ...d, status: 'CANCELLED', reviewOutcome: 'Cancelled by user' } : d
    );
    return { success: true, message: 'Deposit intent cancelled (mock).' } as T;
  }

  if (url.startsWith('/api/wallet/deposits/history')) {
    const deposits = scenario === 'empty' ? [] : clone(mockStore.deposits);
    return {
      success: true,
      deposits,
      pagination: { page: 1, limit: 15, total: deposits.length, totalPages: 1 },
    } as T;
  }

  if (url.startsWith('/api/wallet/ledger')) {
    const entries = scenario === 'empty' ? [] : clone(mockStore.ledger);
    return {
      success: true,
      entries,
      ledger: entries,
      pagination: { page: 1, limit: 15, total: entries.length, totalPages: 1 },
    } as T;
  }

  if (url === '/api/wallet/withdrawals' && method === 'POST') {
    const id = ++mockStore.nextId;
    const amountUsd = Number(body.amount || 50);
    const cents = Math.round(amountUsd * 100);
    const item: WithdrawalHistoryItem = {
      id,
      withdrawalRef: `WTH-${id}`,
      payoutMethod: body.payoutMethod || 'USDT_BEP20',
      requestedUsdCents: cents,
      requestedUsd: amountUsd.toFixed(2),
      fixedFeeUsdCents: 100,
      fixedFeeUsd: '1.00',
      netUsdCents: Math.max(0, cents - 100),
      netUsd: Math.max(0, amountUsd - 1).toFixed(2),
      quotedNetPayoutAmount: Math.max(0, amountUsd - 1).toFixed(2),
      quotedCurrency: 'USDT',
      quoteRate: 1,
      effectiveRate: 1,
      maskedDestinationAddress: String(body.payoutAddress || '0x1a2b••••9a0b'),
      status: 'PENDING',
      simplifiedStatus: { label: 'Pending Review', colorClass: 'badge-yellow', rawStatus: 'PENDING' },
      createdAt: new Date().toISOString(),
    };
    mockStore.withdrawals.unshift(item);
    return { success: true, withdrawal: item, message: 'Mock withdrawal request submitted.' } as T;
  }

  if (url.startsWith('/api/wallet/withdrawals') && method === 'GET') {
    const list = scenario === 'empty' ? [] : clone(mockStore.withdrawals);
    return {
      success: true,
      withdrawals: list,
      pagination: { page: 1, limit: 15, total: list.length, totalPages: 1 },
    } as T;
  }

  // 5. Withdrawal endpoints (strictly enforces Owner-only Site Treasury!)
  if (url === '/api/withdrawals/overview') {
    const isOwner = userHasRole('owner');
    const base = clone(mockWithdrawData);
    if (!isOwner) {
      delete base.siteTreasury;
      base.isOwner = false;
    } else if (base.siteTreasury) {
      base.siteTreasury.siteUsdtBalance = mockStore.siteUsdt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      base.siteTreasury.siteIrtBalance = mockStore.siteIrt;
      base.siteTreasury.isOwner = true;
    }
    if (isWalletZero) {
      base.wallet.availableCents = 0;
      base.wallet.availableUsd = '0.00';
      base.wallet.eligibleWithdrawalCents = 0;
      base.wallet.eligibleWithdrawalUsd = '0.00';
      base.wallet.reservedCents = 0;
      base.wallet.reservedUsd = '0.00';
    } else if (isWalletPopulated) {
      base.wallet.availableCents = 485000;
      base.wallet.availableUsd = '4,850.00';
      base.wallet.eligibleWithdrawalCents = 450000;
      base.wallet.eligibleWithdrawalUsd = '4,500.00';
      base.wallet.reservedCents = 35000;
      base.wallet.reservedUsd = '350.00';
    }
    return base as T;
  }

  if (url.startsWith('/api/withdrawals/history')) {
    const list = scenario === 'empty' ? [] : clone(mockStore.withdrawals);
    return {
      success: true,
      withdrawals: list,
      pagination: { page: 1, limit: 10, total: list.length, totalPages: 1 },
    } as T;
  }

  if (url === '/api/withdrawals/quote') {
    const requestedCents = Number(body.requestedUsdCents || 10000);
    const payoutMethod = body.payoutMethod === 'IRT_BANK' ? 'IRT_BANK' : 'USDT_BEP20';
    const feeCents = payoutMethod === 'USDT_BEP20' ? 100 : 0;
    const netCents = Math.max(0, requestedCents - feeCents);
    const id = ++mockStore.nextId;
    return {
      success: true,
      quote: {
        id,
        withdrawalRef: `WTH-Q-${id}`,
        payoutMethod,
        requestedUsdCents: requestedCents,
        requestedUsd: (requestedCents / 100).toFixed(2),
        fixedFeeUsdCents: feeCents,
        fixedFeeUsd: (feeCents / 100).toFixed(2),
        netUsdCents: netCents,
        netUsd: (netCents / 100).toFixed(2),
        quoteRate: payoutMethod === 'IRT_BANK' ? 112000 : 1,
        effectiveRate: payoutMethod === 'IRT_BANK' ? 112000 : 1,
        rateDiscount: 0,
        quotedNetPayoutAmount: payoutMethod === 'IRT_BANK' ? String(Math.round((netCents / 100) * 112000)) : (netCents / 100).toFixed(2),
        quotedCurrency: payoutMethod === 'IRT_BANK' ? 'IRT' : 'USDT',
        destinationAddress: payoutMethod === 'IRT_BANK' ? 'IR000000000000000000000000' : '0x1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b',
        maskedDestinationAddress: payoutMethod === 'IRT_BANK' ? 'IR••••••••••••••••••••0000' : '0x1a2b••••9a0b',
        status: 'QUOTED',
        simplifiedStatus: { label: 'Quoted', colorClass: 'badge-yellow', rawStatus: 'QUOTED' },
        quoteExpiresAt: new Date(Date.now() + 10 * 60000).toISOString(),
        quoteHash: 'mock-withdraw-quote-hash',
      },
    } as T;
  }

  if (url === '/api/withdrawals/confirm') {
    const id = ++mockStore.nextId;
    const item: WithdrawalHistoryItem = {
      id,
      withdrawalRef: `WTH-${id}`,
      payoutMethod: body.payoutMethod || 'USDT_BEP20',
      requestedUsdCents: 10000,
      requestedUsd: '100.00',
      fixedFeeUsdCents: 100,
      fixedFeeUsd: '1.00',
      netUsdCents: 9900,
      netUsd: '99.00',
      quotedNetPayoutAmount: '99.00',
      quotedCurrency: 'USDT',
      quoteRate: 1,
      effectiveRate: 1,
      maskedDestinationAddress: '0x1a2b••••9a0b',
      status: 'PENDING',
      simplifiedStatus: { label: 'Pending Review', colorClass: 'badge-yellow', rawStatus: 'PENDING' },
      createdAt: new Date().toISOString(),
    };
    mockStore.withdrawals.unshift(item);
    return {
      success: true,
      request: item,
      wallet: { availableCents: 115000, availableUsd: '1,150.00', reservedCents: 25000, reservedUsd: '250.00' },
    } as T;
  }

  if (url === '/api/withdrawals/cancel') {
    return { success: true, message: 'Withdrawal request cancelled (mock).' } as T;
  }

  if (url === '/api/payout-preferences') {
    return { success: true, message: 'Payout preferences saved (mock).' } as T;
  }

  // 6. Profile, Settings, KYC & Booster Portal
  if (url === '/api/user/profile') {
    if (method === 'POST' || method === 'PUT') {
      mockStore.profileOverride = {
        ...mockStore.profileOverride,
        displayName: body.displayName ?? mockStore.profileOverride.displayName,
        phoneNumber: body.phoneNumber ?? mockStore.profileOverride.phoneNumber,
        telegramUsername: body.telegramUsername ?? mockStore.profileOverride.telegramUsername,
        whatsappNumber: body.whatsappNumber ?? mockStore.profileOverride.whatsappNumber,
      };
      return {
        success: true,
        profile: {
          ...mockUserProfileData.profile,
          ...mockStore.profileOverride,
          discordId: currentUser!.discordId,
          username: currentUser!.username,
          displayName: mockStore.profileOverride.displayName ?? currentUser!.displayName,
          roles: currentUser!.roles,
        },
      } as T;
    }
    const baseProfile = clone(mockUserProfileData);
    return {
      ...baseProfile,
      profile: {
        ...baseProfile.profile,
        ...mockStore.profileOverride,
        discordId: currentUser!.discordId,
        username: currentUser!.username,
        displayName: mockStore.profileOverride.displayName ?? currentUser!.displayName,
        phoneNumber: mockStore.profileOverride.phoneNumber ?? currentUser!.phoneNumber ?? baseProfile.profile.phoneNumber,
        telegramUsername: mockStore.profileOverride.telegramUsername ?? currentUser!.telegramUsername ?? baseProfile.profile.telegramUsername,
        whatsappNumber: mockStore.profileOverride.whatsappNumber ?? currentUser!.whatsappNumber ?? baseProfile.profile.whatsappNumber,
        roles: currentUser!.roles,
      },
      approvedGames: (currentUser!.gameApprovals || []).length > 0
        ? currentUser!.gameApprovals!.map((slug) => ({
            gameSlug: slug,
            displayName: slug === 'wow_midnight' ? 'World of Warcraft Midnight' : slug === 'rainbow_six_siege' ? 'Rainbow Six Siege' : slug,
            status: 'APPROVED',
            approvedAt: '2026-02-10T12:00:00Z',
          }))
        : baseProfile.approvedGames,
      pilotVerification: baseProfile.pilotVerification
        ? { ...baseProfile.pilotVerification, status: effectiveKycStatus }
        : null,
      latestApplication: baseProfile.latestApplication
        ? { ...baseProfile.latestApplication, identityStatus: effectiveKycStatus }
        : null,
      discordLinkage: {
        ...baseProfile.discordLinkage,
        discordId: currentUser!.discordId,
        username: currentUser!.username,
        rolesInGuild: currentUser!.roles,
      },
      characters: scenario === 'empty' ? [] : clone(baseProfile.characters),
    } as T;
  }

  if (url === '/api/user/settings') {
    if (method === 'POST' || method === 'PUT') {
      mockStore.userSettings = { ...mockStore.userSettings, ...body };
      return { success: true, settings: clone(mockStore.userSettings) } as T;
    }
    return {
      success: true,
      settings: clone(mockStore.userSettings),
      discordLinkage: {
        discordId: currentUser!.discordId,
        username: currentUser!.username,
        connected: true,
        guildId: '100000000000000999',
        serverName: 'G4X Community Guild (Demo)',
      },
    } as T;
  }

  if (url === '/api/booster/portal-data') {
    const base = clone(mockBoosterPortalData);
    base.boosterInfo.discordId = currentUser!.discordId;
    base.boosterInfo.username = currentUser!.username;
    base.boosterInfo.displayName = currentUser!.displayName ?? null;
    base.boosterInfo.roles = currentUser!.roles;
    if (scenario === 'empty') {
      base.myOrders = [];
      base.availableQueue = [];
      base.characters = [];
    }
    return base as T;
  }

  if (url === '/api/profile/kyc') {
    if (method === 'POST') {
      mockStore.kycStatusOverride = 'pending';
      return { success: true, result: { status: 'pending' }, isVerified: false, message: 'Mock KYC documents submitted for review (pending).' } as T;
    }
    const baseKyc = clone(mockUserKycStatus);
    baseKyc.status = effectiveKycStatus;
    baseKyc.isVerified = effectiveKycStatus === 'verified';
    baseKyc.verifiedAt = effectiveKycStatus === 'verified' ? '2026-02-15T10:00:00Z' : null;
    if (effectiveKycStatus === 'rejected') {
      baseKyc.message = 'Mock KYC rejected: please re-upload a clearer document.';
      if (baseKyc.profileData) {
        baseKyc.profileData.adminNotes = 'Document photo glare detected (simulated rejection).';
      }
    } else if (effectiveKycStatus === 'pending') {
      baseKyc.message = 'Mock KYC submission is pending verification.';
    }
    return baseKyc as T;
  }

  if (url === '/characters/add' || url === '/characters/set-main' || url === '/characters/remove') {
    return { success: true } as T;
  }

  // 7. Advertiser
  if (url === '/api/advertiser/portal-overview') {
    if (!userHasRole('advertiser', 'admin', 'owner', 'staff', 'manager', 'management')) {
      throw makeHttpError(403, 'Advertiser portal requires Advertiser or Management role.');
    }
    const base = clone(mockAdvertiserOverview);
    base.profile.discordId = currentUser!.discordId;
    base.profile.username = currentUser!.username;
    base.profile.displayName = currentUser!.displayName || currentUser!.username;
    base.profile.roles = currentUser!.roles;
    base.deposits = scenario === 'empty' ? [] : clone(mockStore.advertiserDeposits);
    return base as T;
  }

  if (url.startsWith('/api/advertiser/orders')) {
    const orders = scenario === 'empty' ? [] : clone(mockStore.advertiserOrders);
    return {
      success: true,
      tab: 'advertiser',
      counts: { g4x: 1, advertiser: orders.length, needsReview: 0 },
      orders,
      pagination: { page: 1, limit: 10, totalCount: orders.length, totalPages: 1, hasNext: false, hasPrev: false },
    } as T;
  }

  if (url === '/api/advertiser/deposits' && method === 'GET') {
    return { success: true, deposits: scenario === 'empty' ? [] : clone(mockStore.advertiserDeposits) } as T;
  }

  if (url === '/api/advertiser/deposits/intent' && method === 'POST') {
    const id = ++mockStore.nextId;
    const amountUsd = Number(body.amountUsd || 100);
    const intent: DepositIntent = {
      id,
      intentRef: `ADV-DEP-${id}`,
      amountUsd,
      payCurrency: body.payCurrency || 'USDTTRC20',
      paymentId: `NP-MOCK-${id}`,
      invoiceUrl: `https://example.invalid/mock-invoice/${id}`,
      status: 'WAITING',
      createdAt: new Date().toISOString(),
      provider: 'NOWPayments (Mock)',
    };
    mockStore.advertiserDeposits.unshift(intent);
    return {
      success: true,
      deposit: intent,
      instructions: {
        message: 'Simulated advertiser crypto invoice created.',
        invoiceUrl: intent.invoiceUrl,
        payCurrency: intent.payCurrency,
        amountUsd,
        provider: 'NOWPayments (Mock)',
      },
    } as T;
  }

  if (url.startsWith('/api/advertiser/deposits/') && url.endsWith('/cancel') && method === 'POST') {
    return { success: true, message: 'Advertiser deposit cancelled (mock).' } as T;
  }

  if (url === '/api/advertiser/withdrawals' && method === 'POST') {
    const id = ++mockStore.nextId;
    return {
      success: true,
      withdrawal: {
        id,
        ref: `ADV-WTH-${id}`,
        amountUsd: String(body.amount || '50.00'),
        status: 'PENDING',
        payoutAddress: body.payoutAddress || '0x1a2b••••9a0b',
        createdAt: new Date().toISOString(),
      },
      message: 'Advertiser withdrawal submitted (mock).',
    } as T;
  }

  if (url.includes('/change-request') && method === 'POST') {
    return { success: true, message: 'Order change request submitted (mock).' } as T;
  }

  if (url === '/api/orders/create' || url === '/api/management/orders/create') {
    const id = ++mockStore.nextId;
    const orderRef = `ORD-${id}`;
    const newOrder: OrderItem = {
      id,
      orderRef,
      gameSlug: body.gameSlug || 'wow_midnight',
      gameName: 'World of Warcraft Midnight',
      serviceId: Number(body.serviceId || 102),
      serviceName: 'Mythic+ Boosting',
      status: 'open_presign',
      paymentStatus: 'verified',
      source: 'advertiser',
      sourceType: 'advertiser_portal',
      sourceLabel: 'Mock Lab',
      grossAmountUsd: String(body.grossAmountUsd || '100.00'),
      currency: 'USD',
      simplifiedStatus: { label: 'Open Pre-sign', colorClass: 'badge-green', rawStatus: 'open_presign' },
      isPublishable: true,
      authorizedActions: ['publish', 'cancel'],
      notes: body.notes || null,
      title: body.title || orderRef,
      createdAt: new Date().toISOString(),
    };
    mockStore.operationsOrders.unshift(newOrder);
    return { success: true, isFunded: true, order: newOrder } as T;
  }

  // 8. Exchange Marketplace
  const mockExchangeCatalog = {
    games: [
      { id: 'game-wow-midnight', name: 'World of Warcraft', slug: 'wow', iconUrl: '/assets/games/wow-midnight.webp', description: 'Retail & Classic Gold', isActive: true, displayOrder: 1, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
      { id: 'game-poe2', name: 'Path of Exile 2', slug: 'poe2', iconUrl: '/assets/games/poe2.webp', description: 'Divine Orbs & Mirror Shards', isActive: true, displayOrder: 2, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
      { id: 'game-aion2', name: 'Aion 2', slug: 'aion2', iconUrl: '/assets/games/aion2.webp', description: 'Kinah & Tradeable Currency', isActive: true, displayOrder: 3, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
    ],
    currencies: [
      { id: 'curr-wow-gold', gameId: 'game-wow-midnight', name: 'WoW Gold (1M)', slug: 'wow-gold', iconUrl: null, unitLabel: 'M Gold', unitMultiplier: '1000000', decimalPrecision: 0, minTradeBaseUnits: '1', maxTradeBaseUnits: '500', supportedRegionIdsJson: '["reg-eu","reg-us"]', deliveryMethodIdsJson: '["dm-guild","dm-f2f","dm-mail"]', isActive: true, displayOrder: 1, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
      { id: 'curr-poe2-divine', gameId: 'game-poe2', name: 'Divine Orb', slug: 'divine-orb', iconUrl: null, unitLabel: 'Divine', unitMultiplier: '1', decimalPrecision: 0, minTradeBaseUnits: '10', maxTradeBaseUnits: '5000', supportedRegionIdsJson: '["reg-eu","reg-us"]', deliveryMethodIdsJson: '["dm-f2f"]', isActive: true, displayOrder: 2, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
    ],
    regions: [
      { id: 'reg-eu', gameId: null, name: 'Europe (EU)', code: 'EU', isActive: true, displayOrder: 1, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
      { id: 'reg-us', gameId: null, name: 'North America (NA)', code: 'NA', isActive: true, displayOrder: 2, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
    ],
    deliveryMethods: [
      { id: 'dm-guild', name: 'Guild Bank Deposit', code: 'GUILD_BANK', description: 'Direct deposit via verified guild bank', isActive: true, displayOrder: 1, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
      { id: 'dm-f2f', name: 'Face-to-Face In-Game', code: 'FACE_TO_FACE', description: 'Instant in-game trade window handoff', isActive: true, displayOrder: 2, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
    ],
  };

  const mockExchangeOrders = [
    {
      id: 'order-ex-101',
      orderCode: 'G4X-BUY-101',
      game: { id: 'game-wow-midnight', name: 'World of Warcraft', slug: 'wow', iconUrl: '/assets/games/wow-midnight.webp' },
      currency: { id: 'curr-wow-gold', name: 'WoW Gold (1M)', slug: 'wow-gold', iconUrl: null, unitLabel: 'M Gold', unitMultiplier: '1000000', decimalPrecision: 0 },
      region: { id: 'reg-eu', name: 'Europe (EU)', code: 'EU' },
      pricePerUnitCents: 440,
      pricePerUnitUsd: '4.40',
      unitLabelSnapshot: 'M Gold',
      unitMultiplierSnapshot: '1000000',
      minTradeBaseUnits: '2000000',
      maxTradeBaseUnits: '50000000',
      totalCapacityBaseUnits: '100000000',
      reservedCapacityBaseUnits: '15000000',
      remainingCapacityBaseUnits: '85000000',
      filledCapacityBaseUnits: '0',
      requestedQuantityDisplay: '100',
      remainingQuantityDisplay: '85',
      acceptedDeliveryMethodIds: ['dm-guild', 'dm-f2f'],
      instructions: 'EU High-Pop Realms preferred. Escrow release upon screenshot proof.',
      expiresAt: null,
      status: 'ACTIVE',
      createdAt: '2026-12-01T10:00:00Z',
      isMine: false,
      buyer: { discordId: '100000000000000005', username: 'swift_exchanger_demo', displayName: 'Swift (Exchanger)', reputationScore: 99, completedTradesCount: 142, memberSince: '2025-06-01T00:00:00Z' },
    },
  ];

  if (url === '/api/exchange/catalog') {
    return { success: true, data: scenario === 'empty' ? { games: [], currencies: [], regions: [], deliveryMethods: [] } : mockExchangeCatalog } as T;
  }
  if (url === '/api/exchange/eligibility') {
    const hasExchanger = userHasRole('exchanger', 'owner', 'admin');
    return {
      userId: currentUser!.discordId,
      hasExchangerRole: hasExchanger,
      hasPrivilegedBuyerRole: hasExchanger,
      kycStatus: effectiveExchangeKyc,
      kycExpiresAt: null,
      isSuspended: false,
      canCreateBuyOrder: hasExchanger && effectiveExchangeKyc === 'APPROVED',
      canSubmitSellOffer: effectiveExchangeKyc === 'APPROVED',
      activeRoles: currentUser!.roles,
      blockingReasons: [
        ...(hasExchanger ? [] : ['Requires Exchanger role to create buy orders']),
        ...(effectiveExchangeKyc === 'APPROVED' ? [] : [`Exchange KYC status is ${effectiveExchangeKyc}`]),
      ],
    } as T;
  }
  if (url === '/api/exchange/dashboard/buyer' || url === '/api/exchange/dashboard/seller') {
    const balanceCents = isWalletZero ? 0 : isWalletPopulated ? 485000 : 125000;
    const availCents = isWalletZero ? 0 : isWalletPopulated ? 465000 : 110000;
    const reservedCents = isWalletZero ? 0 : isWalletPopulated ? 20000 : 15000;
    const formatUsd = (cents: number) =>
      `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

    return {
      success: true,
      summary: {
        activeBuyOrdersCount: isEmpty ? 0 : 1,
        activeTradesCount: isEmpty ? 0 : 1,
        completedTradesCount: isEmpty ? 0 : 12,
        pendingPaymentsCount: 0,
        pendingApprovalsCount: 0,
        cancelledOrdersCount: 0,
        totalSpentCents: isEmpty ? 0 : 120000,
        totalSpentUsd: isEmpty ? '$0.00' : '$1,200.00',
        totalEarningsCents: isEmpty ? 0 : 145000,
        totalEarningsUsd: isEmpty ? '$0.00' : '$1,450.00',
        pendingEarningsCents: 0,
        pendingEarningsUsd: '$0.00',
        totalOffersCount: isEmpty ? 0 : 1,
        pendingOffersCount: 0,
        totalCurrencySold: [],
        wallet: {
          balanceUsdCents: balanceCents,
          balanceUsdFormatted: formatUsd(balanceCents),
          availableBalanceCents: availCents,
          availableBalanceFormatted: formatUsd(availCents),
          reservedBalanceCents: reservedCents,
          reservedBalanceFormatted: formatUsd(reservedCents),
          frozenBalanceCents: 0,
          isFrozen: false,
        },
        reputation: {
          userId: currentUser!.discordId,
          role: url.includes('buyer') ? 'BUYER' : 'SELLER',
          score: isEmpty ? 0 : 99,
          rating: isEmpty ? 0 : 4.9,
          tier: isEmpty ? 'New' : 'Elite',
          tierColor: isEmpty ? '#9CA3AF' : url.includes('buyer') ? '#38BDF8' : '#10D9A0',
          totalTradesCount: isEmpty ? 0 : 12,
          completedTradesCount: isEmpty ? 0 : 12,
          cancelledTradesCount: 0,
          disputesLostCount: 0,
          completionRatePercent: isEmpty ? 0 : 100,
          avgConfirmationMinutes: 6,
          avgDeliveryMinutes: 10,
        },
        badge: {
          isExchanger: userHasRole('exchanger', 'owner', 'admin'),
          hasPrivilegedBuyerRole: userHasRole('exchanger', 'owner', 'admin'),
          kycStatus: effectiveExchangeKyc,
          canCreateBuyOrder: userHasRole('exchanger', 'owner', 'admin') && effectiveExchangeKyc === 'APPROVED',
        },
      },
      tabs: {
        myBuyOrders: isEmpty ? [] : mockExchangeOrders,
        mySellOffers: [],
        activeTrades: isEmpty
          ? []
          : [
              {
                id: 'TRD-501',
                tradeCode: 'TRD-501',
                buyOrderId: 'order-ex-101',
                sellOfferId: 'OFF-301',
                buyerUserId: 'usr-exch-005',
                buyerDiscordId: currentUser!.discordId,
                sellerUserId: 'usr-booster-003',
                sellerDiscordId: '100000000000000003',
                gameId: 'game-wow-midnight',
                currencyId: 'curr-wow-gold',
                regionId: 'reg-eu',
                deliveryMethodId: 'dm-guild',
                quantityBaseUnits: '10',
                agreedQuantity: 10,
                agreedQuantityDisplay: '10',
                unitLabelSnapshot: 'M Gold',
                unitMultiplierSnapshot: '1000000',
                pricePerUnitCentsSnapshot: 440,
                grossValueCents: 4400,
                totalTradeValueCents: 4400,
                totalTradeValueUsd: '$44.00',
                feeRuleIdSnapshot: 'rule-global-v1',
                feeRuleVersionSnapshot: 1,
                feeRuleScopeSnapshot: 'GLOBAL',
                buyerCommissionBpsSnapshot: 300,
                sellerCommissionBpsSnapshot: 200,
                paymentProcessingModeSnapshot: 'WALLET_ESCROW',
                networkFeeModeSnapshot: 'ABSORBED',
                buyerFeeCents: 132,
                sellerFeeCents: 88,
                netSellerCents: 4312,
                netSellerPayoutUsd: '$43.12',
                buyerTotalPayableCents: 4532,
                status: 'PAYMENT_CONFIRMED',
                capacityReserved: true,
                estimatedDeliveryMinutes: 30,
                sellerNotes: 'Ready on EU-Kazzak Horde Guild Bank.',
                buyerInstructionsSnapshot: mockExchangeOrders[0].instructions,
                createdAt: '2026-12-02T14:00:00Z',
                updatedAt: '2026-12-02T14:15:00Z',
                game: mockExchangeOrders[0].game,
                currency: mockExchangeOrders[0].currency,
                region: mockExchangeOrders[0].region,
                deliveryMethod: { id: 'dm-guild', name: 'Guild Bank Deposit', description: 'Direct deposit via verified guild bank' },
                buyer: { discordId: currentUser!.discordId, username: currentUser!.username, displayName: currentUser!.displayName },
                seller: { discordId: '100000000000000003', username: 'valkyrie_booster_demo', displayName: 'Valkyrie (Booster)' },
                buyOrder: {
                  id: 'order-ex-101',
                  orderCode: 'G4X-BUY-101',
                  game: mockExchangeOrders[0].game,
                  currency: mockExchangeOrders[0].currency,
                  instructions: mockExchangeOrders[0].instructions,
                },
              },
            ],
        completedTrades: [],
        pendingPayments: [],
        pendingApprovals: [],
        cancelledOrders: { cancelledBuyOrders: [], cancelledTrades: [] },
        tradeHistory: [],
      },
    } as T;
  }
  if (url === '/api/exchange/orders' && method === 'GET') {
    const orders = scenario === 'empty' ? [] : mockExchangeOrders;
    return { orders, total: orders.length, page: 1, limit: 12, totalPages: 1 } as T;
  }
  if (url === '/api/exchange/orders' && method === 'POST') {
    return { success: true, message: 'Buy order created (mock).', order: mockExchangeOrders[0] } as T;
  }
  if (url.startsWith('/api/exchange/orders/') && method === 'GET' && !url.includes('/offers')) {
    return mockExchangeOrders[0] as T;
  }
  if (url.startsWith('/api/exchange/orders/') && url.endsWith('/offers')) {
    return { success: true, offers: [] } as T;
  }
  if (url.startsWith('/api/exchange/orders/') && url.includes('/offers/preview')) {
    return {
      success: true,
      preview: {
        grossValueCents: 4400, grossValueUsd: '$44.00', buyerFeeCents: 132, buyerFeeUsd: '$1.32',
        sellerFeeCents: 88, sellerFeeUsd: '$0.88', netSellerCents: 4312, netSellerUsd: '$43.12',
        buyerTotalPayableCents: 4532, buyerTotalPayableUsd: '$45.32',
      },
    } as T;
  }
  if (url === '/api/exchange/my-buy-orders') {
    return { orders: scenario === 'empty' ? [] : mockExchangeOrders } as T;
  }
  const buildMockExchangeTrade = (tradeId: string) => ({
    id: tradeId || 'TRD-501',
    tradeCode: tradeId || 'TRD-501',
    buyOrderId: 'order-ex-101',
    sellOfferId: 'OFF-301',
    buyerUserId: 'usr-exch-005',
    buyerDiscordId: currentUser!.discordId,
    sellerUserId: 'usr-booster-003',
    sellerDiscordId: '100000000000000003',
    gameId: 'game-wow-midnight',
    currencyId: 'curr-wow-gold',
    regionId: 'reg-eu',
    deliveryMethodId: 'dm-guild',
    quantityBaseUnits: '10',
    unitLabelSnapshot: 'M Gold',
    unitMultiplierSnapshot: '1000000',
    pricePerUnitCentsSnapshot: 440,
    grossValueCents: 4400,
    feeRuleIdSnapshot: 'rule-global-v1',
    feeRuleVersionSnapshot: 1,
    feeRuleScopeSnapshot: 'GLOBAL',
    buyerCommissionBpsSnapshot: 300,
    sellerCommissionBpsSnapshot: 200,
    paymentProcessingModeSnapshot: 'WALLET_ESCROW',
    networkFeeModeSnapshot: 'ABSORBED',
    buyerFeeCents: 132,
    sellerFeeCents: 88,
    netSellerCents: 4312,
    buyerTotalPayableCents: 4532,
    status: 'PAYMENT_CONFIRMED',
    capacityReserved: true,
    estimatedDeliveryMinutes: 30,
    sellerNotes: 'Ready on EU-Kazzak Horde Guild Bank.',
    buyerInstructionsSnapshot: mockExchangeOrders[0].instructions,
    createdAt: '2026-12-02T14:00:00Z',
    updatedAt: '2026-12-02T14:15:00Z',
    game: mockExchangeOrders[0].game,
    currency: mockExchangeOrders[0].currency,
    region: mockExchangeOrders[0].region,
    deliveryMethod: { id: 'dm-guild', name: 'Guild Bank Deposit', description: 'Direct deposit via verified guild bank' },
    buyer: { discordId: currentUser!.discordId, username: currentUser!.username, displayName: currentUser!.displayName },
    seller: { discordId: '100000000000000003', username: 'valkyrie_booster_demo', displayName: 'Valkyrie (Booster)' },
    buyOrder: { id: 'order-ex-101', orderCode: 'G4X-BUY-101', instructions: mockExchangeOrders[0].instructions },
    events: [
      { id: 'evt-1', tradeId: tradeId || 'TRD-501', eventType: 'TRADE_CREATED', actorRole: 'SELLER', actorDiscordId: '100000000000000003', toStatus: 'AWAITING_PAYMENT', note: 'Sell offer accepted', createdAt: '2026-12-02T14:00:00Z' },
      { id: 'evt-2', tradeId: tradeId || 'TRD-501', eventType: 'WALLET_ESCROW_FUNDED', actorRole: 'BUYER', actorDiscordId: currentUser!.discordId, fromStatus: 'AWAITING_PAYMENT', toStatus: 'PAYMENT_CONFIRMED', note: 'Escrow locked via central G4X wallet', createdAt: '2026-12-02T14:15:00Z' },
    ],
    discordRoom: null,
  });
  if (url === '/api/exchange/my-sell-offers') {
    return { success: true, offers: [] } as T;
  }
  if (url === '/api/exchange/trades') {
    return { success: true, trades: scenario === 'empty' ? [] : [buildMockExchangeTrade('TRD-501')] } as T;
  }
  if (url.startsWith('/api/exchange/trades/')) {
    const parts = url.split('/');
    const tid = parts[4] || 'TRD-501';
    if (url.endsWith('/checkout')) {
      return {
        success: true,
        trade: buildMockExchangeTrade(tid),
        wallet: { availableBalanceCents: 125000, availableBalanceFormatted: '$1,250.00', canPayWithWallet: true },
        gateways: { walletEnabled: true, nowPaymentsEnabled: true, bankTransferEnabled: true },
      } as T;
    }
    if (url.endsWith('/proofs')) {
      return { success: true, proofs: [] } as T;
    }
    if (url.endsWith('/dispute')) {
      return { success: true, dispute: null } as T;
    }
    return { success: true, trade: buildMockExchangeTrade(tid) } as T;
  }
  if (url.startsWith('/api/exchange/transactions/')) {
    const tid = url.split('/')[4] || 'TRD-501';
    return {
      success: true,
      transaction: {
        tradeId: tid,
        tradeCode: tid,
        orderId: 'order-ex-101',
        orderCode: 'G4X-BUY-101',
        status: 'PAYMENT_CONFIRMED',
        escrowStatus: 'LOCKED',
        game: mockExchangeOrders[0].game,
        currency: { id: 'curr-wow-gold', name: 'WoW Gold (1M)', slug: 'wow-gold', unitLabel: 'M Gold', unitMultiplier: '1000000' },
        region: mockExchangeOrders[0].region,
        quantity: {
          quantityBaseUnits: '10000000',
          unitLabel: 'M Gold',
          unitMultiplier: '1000000',
          formattedDisplay: '10 M Gold',
        },
        buyer: {
          discordId: currentUser!.discordId,
          username: currentUser!.username,
          displayName: currentUser!.displayName ?? currentUser!.username,
          memberSince: '2025-06-01T00:00:00Z',
          reputation: { userId: currentUser!.discordId, role: 'BUYER', score: 99, rating: 4.9, tier: 'Elite', tierColor: '#FACC15', totalTradesCount: 12, completedTradesCount: 12, cancelledTradesCount: 0, disputesLostCount: 0, completionRatePercent: 100, avgConfirmationMinutes: 6, avgDeliveryMinutes: 10 },
        },
        seller: {
          discordId: '100000000000000003',
          username: 'valkyrie_booster_demo',
          displayName: 'Valkyrie (Booster)',
          memberSince: '2025-07-15T00:00:00Z',
          reputation: { userId: '100000000000000003', role: 'SELLER', score: 98, rating: 4.8, tier: 'Trusted', tierColor: '#34D399', totalTradesCount: 24, completedTradesCount: 24, cancelledTradesCount: 0, disputesLostCount: 0, completionRatePercent: 100, avgConfirmationMinutes: 5, avgDeliveryMinutes: 9 },
        },
        unitPriceCents: 440,
        unitPriceUsd: '$4.40',
        grossValueCents: 4400,
        grossValueUsd: '$44.00',
        buyerFeeCents: 132,
        buyerFeeUsd: '$1.32',
        buyerCommissionBpsSnapshot: 300,
        sellerFeeCents: 88,
        sellerFeeUsd: '$0.88',
        sellerCommissionBpsSnapshot: 200,
        netSellerCents: 4312,
        netSellerUsd: '$43.12',
        buyerTotalPayableCents: 4532,
        buyerTotalPayableUsd: '$45.32',
        paymentMethod: 'WALLET',
        paymentStatus: { method: 'WALLET', status: 'CONFIRMED', paymentCode: 'PAY-EX-501', confirmedAt: '2026-12-02T14:15:00Z', gatewayStatus: 'COMPLETED', totalPayableCents: 4532 },
        deliveryStatus: { tradeStatus: 'PAYMENT_CONFIRMED', deliveryMethod: { id: 'dm-guild', name: 'Guild Bank Deposit' }, estimatedDeliveryMinutes: 30, discordRoom: null },
        proofs: [],
        approvalStatus: { tradeStatus: 'PAYMENT_CONFIRMED', isAwaitingFinalApproval: false, dispute: null },
        settlementDetails: null,
        timeline: buildMockExchangeTrade(tid).events,
        viewerContext: { isBuyer: true, isSeller: false, isStaff: userHasRole('staff', 'admin', 'owner') },
        createdAt: '2026-12-02T14:00:00Z',
        updatedAt: '2026-12-02T14:15:00Z',
      },
    } as T;
  }
  if (url === '/api/exchange/config/discord') {
    return { success: true, config: { autoCreateRooms: true, guildName: 'G4X Community Guild (Demo)' } } as T;
  }

  // 9. Operations, Staff, Management & KYC Review (strictly gated)
  if (url === '/api/staff/overview') {
    if (!userHasRole('staff', 'manager', 'management', 'admin', 'owner')) {
      throw makeHttpError(403, 'Staff operations require Staff or higher role.');
    }
    return clone(mockStaffOverview) as T;
  }
  if (url === '/api/management/overview') {
    if (!userHasRole('manager', 'management', 'admin', 'owner')) {
      throw makeHttpError(403, 'Management portal requires Management or Admin role.');
    }
    return clone(mockManagementOverview) as T;
  }
  if (url.startsWith('/api/management/kyc/applications')) {
    if (!userHasRole('owner', 'admin', 'manager', 'management')) {
      throw makeHttpError(403, 'KYC Review is restricted to Owner, Admin, and Manager roles.');
    }
    if (url.endsWith('/decision') && method === 'POST') {
      const appId = Number(url.split('/')[5]);
      const nextStatus = body.decision === 'reject' ? 'rejected' : body.decision === 'verify_identity' ? 'approved' : 'pending';
      const nextIdentity = body.decision === 'verify_identity' ? 'verified' : body.decision === 'reject' ? 'rejected' : 'pending';
      mockStore.kycApplications = mockStore.kycApplications.map((a) =>
        a.id === appId ? { ...a, status: nextStatus, identityStatus: nextIdentity, reviewedAt: new Date().toISOString() } : a
      );
      if (mockStore.kycDetails[appId]) {
        mockStore.kycDetails[appId].application.status = nextStatus;
        mockStore.kycDetails[appId].application.identityStatus = nextIdentity;
      }
      return { success: true, message: `KYC decision '${body.decision}' applied (mock).` } as T;
    }
    const maybeId = Number(url.split('/')[5]);
    if (!Number.isNaN(maybeId) && maybeId > 0) {
      return clone(mockStore.kycDetails[maybeId] || mockStore.kycDetails[101]) as T;
    }
    const apps = scenario === 'empty' ? [] : clone(mockStore.kycApplications);
    return {
      success: true,
      applications: apps,
      pagination: { page: 1, limit: 10, total: apps.length, totalPages: 1 },
    } as T;
  }

  if (url === '/api/management/orders' || url === '/api/operations/orders' || url === '/api/orders') {
    const orders = scenario === 'empty' ? [] : clone(mockStore.operationsOrders);
    return {
      success: true,
      orders,
      counts: { g4x: orders.length, advertiser: 1, needsReview: 0 },
      pagination: { page: 1, limit: 15, total: orders.length, totalPages: 1, hasNext: false, hasPrev: false },
    } as T;
  }
  if (url.startsWith('/api/management/orders/') && method === 'GET') {
    const id = Number(url.split('/')[4]);
    const found = mockStore.operationsOrders.find((o) => o.id === id) || mockStore.operationsOrders[0];
    const diagnostics = buildMockOrderDiagnostics(found);
    return { success: true, order: diagnostics, diagnostics } as T;
  }
  if (url.startsWith('/api/orders/') && method === 'POST') {
    const id = Number(url.split('/')[3]);
    const action = url.split('/')[4] || 'update';
    const nextStatus = action === 'cancel' ? 'cancelled' : action === 'publish' ? 'active' : action === 'complete' ? 'completed' : 'active';
    mockStore.operationsOrders = mockStore.operationsOrders.map((o) =>
      o.id === id ? { ...o, status: nextStatus, simplifiedStatus: { label: nextStatus.toUpperCase(), colorClass: nextStatus === 'cancelled' ? 'badge-red' : 'badge-green', rawStatus: nextStatus } } : o
    );
    return { success: true, message: `Order ${action} applied (mock).` } as T;
  }
  if (url.startsWith('/api/management/approved-boosters')) {
    return {
      success: true,
      boosters: [
        { userId: '100000000000000003', username: 'valkyrie_booster_demo', displayName: 'Valkyrie (Booster)', roles: ['booster', 'pilot'], hasActiveReservation: false, activeOrderId: null },
      ],
    } as T;
  }
  if (url.startsWith('/api/management/applications') || url.startsWith('/api/operations/applications')) {
    return {
      success: true,
      applications: scenario === 'empty' ? [] : clone(mockStore.kycApplications),
      pagination: { page: 1, limit: 15, total: scenario === 'empty' ? 0 : mockStore.kycApplications.length, totalPages: 1 },
    } as T;
  }
  if (url.startsWith('/api/management/channel-mappings')) {
    return { success: true, mappings: [] } as T;
  }
  if (url.includes('pending-proofs')) {
    return { success: true, proofs: [], pagination: { page: 1, limit: 15, total: 0, totalPages: 1 } } as T;
  }
  if (url.includes('disputes')) {
    return { success: true, disputes: [], pagination: { page: 1, limit: 15, total: 0, totalPages: 1 } } as T;
  }

  // 10. Admin Portal (strictly gated)
  if (url.startsWith('/api/admin/')) {
    if (!userHasRole('owner', 'admin', 'manager', 'management')) {
      throw makeHttpError(403, 'Admin portal access denied.');
    }
    if (url === '/api/admin/overview') {
      return clone(mockAdminOverview) as T;
    }
    if (url.startsWith('/api/admin/finance/wallets')) {
      if (url.endsWith('/adjust') || url.endsWith('/freeze')) {
        return { success: true, message: 'Wallet control applied (mock).' } as T;
      }
      const wallets = scenario === 'empty' ? [] : Object.values(MOCK_PROFILES)
        .filter((p) => p.user !== null)
        .map((p) => ({
          discordId: p.user!.discordId,
          username: p.user!.username,
          displayName: p.user!.displayName || p.user!.username,
          roles: p.user!.roles,
          availableBalance: 1250,
          availableBalanceCents: 125000,
          pendingEscrowBalance: 150,
          pendingEscrowCents: 15000,
          frozenBalance: 0,
          frozenBalanceCents: 0,
          isFrozen: false,
          payoutAddress: '0x1a2b••••9a0b',
          payoutMethod: 'USDT_BEP20',
          updatedAt: '2026-12-01T00:00:00Z',
        }));
      return {
        success: true,
        wallets,
        totals: { totalUsersCount: wallets.length, totalAvailableUsd: wallets.length * 1250, totalEscrowUsd: wallets.length * 150, totalFrozenUsd: 0, frozenWalletsCount: 0 },
      } as T;
    }
    if (url.startsWith('/api/admin/finance/deposits')) {
      return {
        success: true,
        gatewayHealth: { configured: true, ipnSecretConfigured: true, isSandbox: true, baseUrl: 'https://sandbox.example.invalid', apiConnected: true, statusMessage: 'Mock Sandbox Connected' },
        kpis: { totalConfirmedUsd: 500, pendingCount: 1, partiallyPaidCount: 0, failedOrExpiredCount: 0 },
        deposits: scenario === 'empty' ? [] : clone(mockStore.advertiserDeposits).map((d) => ({
          ...d,
          userId: '100000000000000004',
          username: 'admaster_demo',
          displayName: 'AdMaster (Advertiser)',
          advertiserRank: 'DIAMOND',
          isSandbox: true,
          gatewayStatus: d.status,
          ipnVerified: d.status === 'CONFIRMED',
          ipnHistory: [],
        })),
      } as T;
    }
    if (url.startsWith('/api/admin/deposits')) {
      return { success: true, deposits: scenario === 'empty' ? [] : clone(mockStore.deposits), pagination: { page: 1, limit: 15, total: mockStore.deposits.length, totalPages: 1 } } as T;
    }
    if (url.startsWith('/api/admin/withdrawals')) {
      return { success: true, withdrawals: scenario === 'empty' ? [] : clone(mockStore.withdrawals), pagination: { page: 1, limit: 15, total: mockStore.withdrawals.length, totalPages: 1 } } as T;
    }
    if (url.startsWith('/api/admin/order-change-requests')) {
      return { success: true, requests: [], count: 0 } as T;
    }
    if (url.startsWith('/api/admin/orders/') && url.endsWith('/edit-data')) {
      return { success: true, order: buildMockOrderDiagnostics(mockStore.operationsOrders[0]) } as T;
    }
    if (url.startsWith('/api/admin/users/') && url.endsWith('/details')) {
      return {
        success: true,
        user: {
          profile: { ...mockUserProfileData.profile },
          roles: currentUser!.roles,
          gameApprovals: [],
          wowCharacters: mockUserProfileData.characters,
          kyc: { status: 'verified', isVerified: true, verifiedAt: '2026-02-15T10:00:00Z', documents: { identity: true, passport: false, selfie: true, totalUploaded: 2 }, pilotVerifications: [] },
          financialSummary: { availableBalance: 125000, availableBalanceFormatted: '$1,250.00', pendingEscrowBalance: 15000, pendingEscrowBalanceFormatted: '$150.00', reservedBalance: 15000, reservedBalanceFormatted: '$150.00', totalLifetimeEarnings: 485000, totalLifetimeEarningsFormatted: '$4,850.00', totalWithdrawn: 310000, totalWithdrawnFormatted: '$3,100.00' },
        },
      } as T;
    }
    if (url.startsWith('/api/admin/users')) {
      const users = Object.values(MOCK_PROFILES).filter((p) => p.user !== null).map((p) => ({
        ...p.user!,
        createdAt: '2026-01-15T00:00:00Z',
        roles: p.user!.roles,
      }));
      return { success: true, users: scenario === 'empty' ? [] : users, pagination: { page: 1, limit: 20, total: users.length, totalPages: 1 } } as T;
    }
    if (url === '/api/admin/games') {
      return { success: true, games: clone(mockPublicGames) } as T;
    }
    if (url === '/api/admin/policy') {
      const publishedVersion = clone(mockStore.policy);
      const draftVersion = {
        ...clone(mockStore.policy),
        id: mockStore.policy.id + 1,
        versionNumber: mockStore.policy.versionNumber + 1,
        status: 'DRAFT' as const,
        publishedAt: null,
        discordSyncStatus: 'NOT_CONFIGURED' as const,
      };
      return {
        success: true,
        document: {
          id: publishedVersion.documentId,
          slug: 'community-policy',
          title: publishedVersion.title,
          currentPublishedVersionId: publishedVersion.id,
        },
        draftVersion,
        publishedVersion,
        discrepancies: [],
      } as T;
    }
    if (url === '/api/admin/policy/versions') {
      const published = clone(mockStore.policy);
      return {
        success: true,
        versions: [
          {
            id: published.id,
            versionNumber: published.versionNumber,
            status: published.status,
            title: published.title,
            effectiveDate: published.effectiveDate,
            publishedAt: published.publishedAt,
            authorDiscordId: published.authorDiscordId,
            publisherDiscordId: published.publisherDiscordId,
            lastEditorDiscordId: published.lastEditorDiscordId,
            changelog: published.changelog,
            discordSyncStatus: published.discordSyncStatus,
            discordSyncResult: published.discordSyncResult,
            discordSyncedAt: published.discordSyncedAt,
            createdAt: published.publishedAt || '2026-12-01T00:00:00.000Z',
            isCurrentPublished: true,
          },
        ],
      } as T;
    }
    if (url === '/api/admin/policy/draft' && (method === 'PUT' || method === 'POST')) {
      const body = parseJsonBody(options);
      if (body.title) mockStore.policy.title = String(body.title);
      if (Array.isArray(body.sections)) mockStore.policy.sections = body.sections;
      return {
        success: true,
        draftVersion: { ...clone(mockStore.policy), status: 'DRAFT' as const },
        message: 'Policy draft saved (mock).',
      } as T;
    }
    if (url.startsWith('/api/admin/policy/') && method === 'POST') {
      return {
        success: true,
        publishedVersion: clone(mockStore.policy),
        newDraftVersion: { ...clone(mockStore.policy), status: 'DRAFT' as const },
        syncResult: { status: 'SYNCED' },
        message: 'Policy action applied (mock).',
      } as T;
    }
    if (url === '/api/admin/roles-matrix') {
      return {
        success: true,
        roles: ['owner', 'admin', 'manager', 'staff', 'booster', 'advertiser', 'exchanger'],
        permissionsMatrix: {
          owner: ['*'],
          admin: ['manage_orders', 'manage_kyc', 'manage_users', 'review_deposits', 'review_withdrawals'],
          manager: ['manage_orders', 'manage_kyc', 'assign_boosters'],
          staff: ['verify_proofs', 'view_orders'],
          booster: ['claim_orders', 'submit_proofs', 'request_withdrawals'],
          advertiser: ['create_orders', 'fund_wallet', 'track_advertiser_orders'],
          exchanger: ['trade_gold', 'fund_escrow'],
        },
        allPermissions: ['*'],
      } as T;
    }
    if (url === '/api/admin/exchange/overview') {
      return {
        success: true,
        kpis: {
          totalCompletedTradesVolumeCents: 440000,
          totalPlatformRevenueCents: 22000,
          activeEscrowReservedCents: 4400,
          disputedEscrowFrozenCents: 0,
          awaitingFinalApprovalCount: 0,
          activeDisputesCount: 0,
          pendingKycRequestsCount: 0,
          activeTradesCount: 1,
          totalCompletedTradesCount: 12,
        },
        recentSettlements: [],
      } as T;
    }
    if (url.startsWith('/api/admin/exchange/')) {
      return {
        success: true,
        queue: [],
        trades: [],
        offers: [],
        payments: [],
        disputes: [],
        exchangers: [],
        settlements: [],
        kycRequests: [],
        logs: [],
        total: 0,
        pagination: { page: 1, limit: 15, total: 0, totalPages: 1 },
      } as T;
    }
    if (url === '/api/admin/financial-accounts/platform-overview') {
      return clone(mockPlatformBalanceOverview) as T;
    }
    if (url === '/api/admin/financial-accounts/toman-overview') {
      return clone(mockTomanAccountsOverview) as T;
    }
    if (url.startsWith('/api/admin/financial-accounts')) {
      return { success: true, count: mockStore.financialAccounts.length, accounts: clone(mockStore.financialAccounts), transfers: clone(mockStore.transfers) } as T;
    }
    if (url.startsWith('/api/admin/financial-reports/')) {
      const makeMetric = (minor: number, prevMinor: number | null = null) => ({
        valueMinor: minor,
        formatted: `$${(minor / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        previousValueMinor: prevMinor,
        formattedPrevious: prevMinor !== null ? `$${(prevMinor / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : null,
        changePercentage: prevMinor ? Number((((minor - prevMinor) / prevMinor) * 100).toFixed(1)) : null,
        trend: prevMinor === null ? ('neutral' as const) : minor >= prevMinor ? ('up' as const) : ('down' as const),
      });
      const makeCount = (count: number, prev: number | null = null) => ({
        count,
        previousCount: prev,
        changePercentage: prev ? Number((((count - prev) / prev) * 100).toFixed(1)) : null,
        trend: prev === null ? ('neutral' as const) : count >= prev ? ('up' as const) : ('down' as const),
      });
      const buildPlatformSummary = (platformKey: string, platformName: string, gross: number, ordersCount: number) => ({
        platformKey,
        platformName,
        currency: 'USD' as const,
        totalOrders: makeCount(ordersCount, Math.max(0, ordersCount - 4)),
        completedOrders: makeCount(Math.max(0, ordersCount - 3), Math.max(0, ordersCount - 6)),
        activeOrders: makeCount(ordersCount > 0 ? 2 : 0, 2),
        cancelledOrders: makeCount(ordersCount > 0 ? 1 : 0, 1),
        grossRevenue: makeMetric(gross, Math.round(gross * 0.9)),
        platformFees: makeMetric(Math.round(gross * 0.1), Math.round(gross * 0.09)),
        netRevenue: makeMetric(Math.round(gross * 0.9), Math.round(gross * 0.81)),
        boosterCosts: makeMetric(Math.round(gross * 0.65), Math.round(gross * 0.6)),
        advertiserCosts: makeMetric(Math.round(gross * 0.05), Math.round(gross * 0.04)),
        netProfit: makeMetric(Math.round(gross * 0.2), Math.round(gross * 0.17)),
        totalWithdrawalsMinor: Math.round(gross * 0.5),
        formattedTotalWithdrawals: `$${((gross * 0.5) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        pendingWithdrawalsMinor: 240000,
        formattedPendingWithdrawals: '$2,400.00',
        currentPlatformBalanceMinor: 1850000,
        formattedCurrentPlatformBalance: '$18,500.00',
        pendingOrderValueMinor: 64000,
        formattedPendingOrderValue: '$640.00',
      });
      const dateRange = {
        startDate: '2026-03-01T00:00:00Z',
        endDate: '2026-03-31T23:59:59Z',
        periodLabel: 'March 2026 (Mock)',
        previousPeriodLabel: 'February 2026 (Mock)',
      };
      const emptyMode = scenario === 'empty';
      const platforms = emptyMode
        ? []
        : [
            buildPlatformSummary('direct', 'G4X Direct', 3200000, 145),
            buildPlatformSummary('eldorado', 'Eldorado', 2100000, 96),
            buildPlatformSummary('skycoach', 'Skycoach', 1450000, 62),
            buildPlatformSummary('overgear', 'Overgear', 980000, 44),
            buildPlatformSummary('kingboost', 'Kingboost', 690000, 31),
          ];
      const advertiserBoosts = {
        totalAdvertiserOrders: makeCount(emptyMode ? 0 : 48, emptyMode ? 0 : 41),
        completedAdvertiserOrders: makeCount(emptyMode ? 0 : 42, emptyMode ? 0 : 37),
        activeAdvertiserOrders: makeCount(emptyMode ? 0 : 4, emptyMode ? 0 : 3),
        cancelledAdvertiserOrders: makeCount(emptyMode ? 0 : 2, emptyMode ? 0 : 1),
        grossAdvertiserRevenue: makeMetric(emptyMode ? 0 : 1680000, emptyMode ? 0 : 1420000),
        platformFees: makeMetric(emptyMode ? 0 : 168000, emptyMode ? 0 : 142000),
        advertiserPayment: makeMetric(emptyMode ? 0 : 252000, emptyMode ? 0 : 213000),
        boosterPayouts: makeMetric(emptyMode ? 0 : 980000, emptyMode ? 0 : 850000),
        additionalCosts: makeMetric(emptyMode ? 0 : 42000, emptyMode ? 0 : 35000),
        netAdvertiserProfit: makeMetric(emptyMode ? 0 : 238000, emptyMode ? 0 : 180000),
        originPlatformBreakdown: emptyMode
          ? []
          : [
              { platformKey: 'direct', platformName: 'G4X Direct', ordersCount: 28, grossRevenueMinor: 1020000, formattedGrossRevenue: '$10,200.00', netProfitMinor: 153000, formattedNetProfit: '$1,530.00' },
              { platformKey: 'eldorado', platformName: 'Eldorado', ordersCount: 20, grossRevenueMinor: 660000, formattedGrossRevenue: '$6,600.00', netProfitMinor: 85000, formattedNetProfit: '$850.00' },
            ],
      };
      const revenueOverTime = emptyMode
        ? []
        : [
            { date: '2026-03-01', label: 'Mar 1', grossRevenueMinor: 1850000, netRevenueMinor: 1665000, netProfitMinor: 370000, boosterCostsMinor: 1202500, ordersCount: 82, advertiserRevenueMinor: 340000 },
            { date: '2026-03-10', label: 'Mar 10', grossRevenueMinor: 2140000, netRevenueMinor: 1926000, netProfitMinor: 428000, boosterCostsMinor: 1391000, ordersCount: 95, advertiserRevenueMinor: 420000 },
            { date: '2026-03-20', label: 'Mar 20', grossRevenueMinor: 2210000, netRevenueMinor: 1989000, netProfitMinor: 442000, boosterCostsMinor: 1436500, ordersCount: 101, advertiserRevenueMinor: 460000 },
            { date: '2026-03-30', label: 'Mar 30', grossRevenueMinor: 2220000, netRevenueMinor: 1998000, netProfitMinor: 444000, boosterCostsMinor: 1443000, ordersCount: 100, advertiserRevenueMinor: 460000 },
          ];
      if (url.startsWith('/api/admin/financial-reports/consolidated')) {
        return {
          success: true,
          periodType: 'MONTHLY',
          dateRange,
          summary: buildPlatformSummary('all', 'All Platforms', emptyMode ? 0 : 8420000, emptyMode ? 0 : 378),
          platforms,
          advertiserBoosts,
          charts: {
            revenueOverTime,
            platformRevenueBreakdown: emptyMode
              ? []
              : [
                  { platformKey: 'direct', platformName: 'G4X Direct', grossRevenueMinor: 3200000, formattedGrossRevenue: '$32,000.00', netProfitMinor: 640000, formattedNetProfit: '$6,400.00', ordersCount: 145, revenueSharePercentage: 38.0 },
                  { platformKey: 'eldorado', platformName: 'Eldorado', grossRevenueMinor: 2100000, formattedGrossRevenue: '$21,000.00', netProfitMinor: 420000, formattedNetProfit: '$4,200.00', ordersCount: 96, revenueSharePercentage: 24.9 },
                  { platformKey: 'skycoach', platformName: 'Skycoach', grossRevenueMinor: 1450000, formattedGrossRevenue: '$14,500.00', netProfitMinor: 290000, formattedNetProfit: '$2,900.00', ordersCount: 62, revenueSharePercentage: 17.2 },
                  { platformKey: 'overgear', platformName: 'Overgear', grossRevenueMinor: 980000, formattedGrossRevenue: '$9,800.00', netProfitMinor: 196000, formattedNetProfit: '$1,960.00', ordersCount: 44, revenueSharePercentage: 11.6 },
                  { platformKey: 'kingboost', platformName: 'Kingboost', grossRevenueMinor: 690000, formattedGrossRevenue: '$6,900.00', netProfitMinor: 138000, formattedNetProfit: '$1,380.00', ordersCount: 31, revenueSharePercentage: 8.2 },
                ],
          },
          generatedAt: new Date().toISOString(),
        } as T;
      }
      if (url.startsWith('/api/admin/financial-reports/platform/')) {
        const key = url.split('/api/admin/financial-reports/platform/')[1]?.split('?')[0] || 'direct';
        const label = key.charAt(0).toUpperCase() + key.slice(1);
        return {
          success: true,
          platformKey: key,
          platformName: label,
          periodType: 'MONTHLY',
          dateRange,
          summary: buildPlatformSummary(key, label, emptyMode ? 0 : 2100000, emptyMode ? 0 : 96),
          charts: { revenueOverTime },
          generatedAt: new Date().toISOString(),
        } as T;
      }
      if (url.startsWith('/api/admin/financial-reports/advertiser-boosts')) {
        return {
          success: true,
          periodType: 'MONTHLY',
          dateRange,
          summary: advertiserBoosts,
          charts: { performanceOverTime: revenueOverTime },
          generatedAt: new Date().toISOString(),
        } as T;
      }
      if (url.startsWith('/api/admin/financial-reports/orders')) {
        const orders = emptyMode
          ? []
          : [
              {
                id: 501,
                orderRef: 'ORD-501',
                externalOrderId: 'EXT-9001',
                gameSlug: 'wow',
                platformKey: 'direct',
                platformName: 'G4X Direct',
                isAdvertiserBoost: true,
                advertiserId: 'adv-demo-005',
                advertiserName: 'DemoAdvertiser',
                status: 'COMPLETED',
                paymentStatus: 'PAID',
                currency: 'USD',
                grossAmountMinor: 18000,
                formattedGross: '$180.00',
                platformFeeMinor: 1800,
                formattedPlatformFee: '$18.00',
                boosterCostMinor: 11700,
                formattedBoosterCost: '$117.00',
                advertiserCostMinor: 1800,
                formattedAdvertiserCost: '$18.00',
                netProfitMinor: 2700,
                formattedNetProfit: '$27.00',
                createdAt: '2026-03-15T12:00:00Z',
                completedAt: '2026-03-16T18:00:00Z',
              },
            ];
        return { success: true, orders, total: orders.length, page: 1, limit: 15, totalPages: 1 } as T;
      }
    }
    if (url.startsWith('/api/admin/financial-analytics') || url.startsWith('/api/admin/financial-reports') || url.startsWith('/api/admin/financial-ledger')) {
      return {
        success: true,
        snapshots: [],
        entries: [],
        reports: [],
        schedules: [],
        reconciliations: [],
        auditLogs: [],
        tier: 'TIER_1_OWNER',
        canViewDoubleEntry: userHasRole('owner'),
        pagination: { page: 1, limit: 15, total: 0, totalPages: 1 },
      } as T;
    }
    if (url.startsWith('/api/admin/audit-logs')) {
      return { success: true, logs: clone(mockAdminOverview.recentAudits), total: mockAdminOverview.recentAudits.length } as T;
    }
  }

  // 11. Owner Portal & Owner Finance Center (strictly Owner-only!)
  if (url.startsWith('/api/owner/')) {
    if (!userHasRole('owner')) {
      throw makeHttpError(403, 'Owner-exclusive endpoint. Access restricted to Owner.');
    }
    if (url === '/api/owner/overview') {
      return clone(mockOwnerOverview) as T;
    }
    if (url === '/api/owner/treasury') {
      const t = clone(mockWithdrawData.siteTreasury!);
      t.siteUsdtBalance = mockStore.siteUsdt.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      t.siteIrtBalance = mockStore.siteIrt;
      return { success: true, ...t } as T;
    }
    if (url === '/api/owner/treasury/adjust' && method === 'POST') {
      const amount = Number(body.amount || 0);
      const delta = body.action === 'WITHDRAW' ? -amount : amount;
      if (body.currency === 'USDT') mockStore.siteUsdt = Math.max(0, mockStore.siteUsdt + delta);
      else mockStore.siteIrt = Math.max(0, mockStore.siteIrt + delta);
      return {
        success: true,
        currency: body.currency,
        action: body.action,
        amount,
        newBalance: body.currency === 'USDT' ? `${mockStore.siteUsdt} USDT` : `${mockStore.siteIrt} IRT`,
        message: 'Treasury adjusted (mock).',
      } as T;
    }
    if (url === '/api/owner/finance-center/overview') {
      const ov = clone(mockOwnerFinanceCenterOverview);
      ov.ownerId = currentUser!.discordId;
      return ov as T;
    }
    if (url === '/api/owner/finance-center/accounts' && method === 'GET') {
      const accounts = scenario === 'empty' ? [] : clone(mockStore.financialAccounts);
      return {
        success: true,
        count: accounts.length,
        accounts,
        siteTreasury: { usdtBalance: mockStore.siteUsdt, irtBalance: mockStore.siteIrt },
      } as T;
    }
    if (url === '/api/owner/finance-center/accounts' && method === 'POST') {
      const id = `acc-${++mockStore.nextId}`;
      const opening = Number(body.openingBalance || 0);
      const newAcc: FinancialAccountItem = {
        id,
        accountRef: body.accountRef || id,
        name: body.name || 'New Mock Account',
        category: body.category || 'INTERNAL',
        accountType: body.accountType || 'USD_WALLET',
        currency: body.currency || 'USD',
        openingBalance: opening,
        currentBalance: opening,
        reservedBalance: 0,
        availableBalance: opening,
        formattedCurrent: String(opening),
        formattedAvailable: String(opening),
        formattedReserved: '0',
        status: 'ACTIVE',
        bankName: body.bankName || null,
        accountNumber: body.accountNumber || null,
        iban: body.iban || null,
        cardNumber: body.cardNumber || null,
        notes: body.notes || null,
        metadata: { isClearing: false },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      mockStore.financialAccounts.push(newAcc);
      return { success: true, message: 'Financial account created (mock).', account: newAcc } as T;
    }
    if (url.startsWith('/api/owner/finance-center/accounts/') && method === 'PATCH') {
      const idOrRef = decodeURIComponent(url.split('/')[5] || '');
      let updated: FinancialAccountItem | null = null;
      mockStore.financialAccounts = mockStore.financialAccounts.map((acc) => {
        if (acc.id === idOrRef || acc.accountRef === idOrRef) {
          updated = { ...acc, ...body, updatedAt: new Date().toISOString() };
          return updated;
        }
        return acc;
      });
      return { success: true, message: 'Account updated (mock).', account: updated || mockStore.financialAccounts[0] } as T;
    }
    if (url.startsWith('/api/owner/finance-center/accounts/') && url.endsWith('/status') && method === 'POST') {
      const idOrRef = decodeURIComponent(url.split('/')[5] || '');
      let updated: FinancialAccountItem | null = null;
      mockStore.financialAccounts = mockStore.financialAccounts.map((acc) => {
        if (acc.id === idOrRef || acc.accountRef === idOrRef) {
          updated = { ...acc, status: body.status || 'ACTIVE', updatedAt: new Date().toISOString() };
          return updated;
        }
        return acc;
      });
      return { success: true, message: 'Account status updated (mock).', account: updated || mockStore.financialAccounts[0] } as T;
    }
    if (url.startsWith('/api/owner/finance-center/accounts/') && url.endsWith('/adjustments') && method === 'POST') {
      const idOrRef = decodeURIComponent(url.split('/')[5] || '');
      const amt = Number(body.amount || 0);
      const sign = body.adjustmentType === 'DEBIT' ? -1 : 1;
      mockStore.financialAccounts = mockStore.financialAccounts.map((acc) => {
        if (acc.id === idOrRef || acc.accountRef === idOrRef) {
          const nextBal = Math.max(0, acc.currentBalance + sign * amt);
          return { ...acc, currentBalance: nextBal, availableBalance: Math.max(0, nextBal - acc.reservedBalance), formattedCurrent: String(nextBal), formattedAvailable: String(Math.max(0, nextBal - acc.reservedBalance)), updatedAt: new Date().toISOString() };
        }
        return acc;
      });
      return { success: true, message: 'Account adjustment recorded (mock).', transaction: mockStore.transactions[0] } as T;
    }
    if (url.startsWith('/api/owner/finance-center/accounts/') && url.endsWith('/correct-balance') && method === 'POST') {
      const idOrRef = decodeURIComponent(url.split('/')[5] || '');
      const observed = Number(body.observedBalanceMinor || 0);
      let updated: FinancialAccountItem | null = null;
      mockStore.financialAccounts = mockStore.financialAccounts.map((acc) => {
        if (acc.id === idOrRef || acc.accountRef === idOrRef) {
          updated = { ...acc, currentBalance: observed, availableBalance: Math.max(0, observed - acc.reservedBalance), formattedCurrent: String(observed), formattedAvailable: String(Math.max(0, observed - acc.reservedBalance)), updatedAt: new Date().toISOString() };
          return updated;
        }
        return acc;
      });
      return { success: true, noChange: false, account: updated || mockStore.financialAccounts[0], transaction: mockStore.transactions[0], reconciliationRef: `REC-${++mockStore.nextId}` } as T;
    }
    if (url === '/api/owner/finance-center/exchange-rate') {
      return { success: true, fromCurrency: 'USD', toCurrency: 'IRR', numericRate: 112000, source: 'MOCK', effectiveAt: new Date().toISOString(), rateRef: 'RATE-MOCK-1' } as T;
    }
    if (url === '/api/owner/finance-center/transfers' && method === 'POST') {
      const id = `trf-${++mockStore.nextId}`;
      const amt = Number(body.sourceAmount || 0);
      const transfer: InternalTransferItem = {
        id,
        transferRef: `TRF-${mockStore.nextId}`,
        idempotencyKey: body.idempotencyKey || `idem-${id}`,
        transferType: 'SAME_CURRENCY',
        sourceAccountId: body.sourceAccountId,
        sourceAccountName: 'Source Account',
        sourceCurrency: 'USD',
        formattedSourceAmount: String(amt),
        destinationAccountId: body.destinationAccountId,
        destinationAccountName: 'Destination Account',
        destinationCurrency: 'USD',
        sourceAmount: amt,
        destinationAmount: amt,
        formattedDestinationAmount: String(amt),
        exchangeRate: body.exchangeRate || 1,
        feeAmount: Number(body.feeAmount || 0),
        formattedFee: String(Number(body.feeAmount || 0)),
        status: 'COMPLETED',
        description: body.description || 'Mock internal transfer',
        attachmentUrl: body.attachmentUrl || null,
        adminId: currentUser!.discordId,
        adminUsername: currentUser!.username,
        createdAt: new Date().toISOString(),
      };
      mockStore.transfers.unshift(transfer);
      return { success: true, message: 'Internal transfer executed (mock).', transfer } as T;
    }
    if (url.startsWith('/api/owner/finance-center/transactions')) {
      const transactions = scenario === 'empty' ? [] : clone(mockStore.transactions);
      return {
        success: true,
        transactions,
        summary: {
          externalMoneyInByCurrency: { USD: 50000 },
          externalMoneyOutByCurrency: {},
          internalTransferVolumeByCurrency: {},
          currencyExchangeSourceVolumeByCurrency: { IRR: 112000000 },
          pendingCount: 0,
          totalMatchedCount: transactions.length,
        },
        pagination: { page: 1, limit: 20, total: transactions.length, totalPages: 1 },
      } as T;
    }
    if (url === '/api/owner/finance-center/payments-summary') {
      return clone(mockPaymentsSummary) as T;
    }
    if (url === '/api/owner/finance-center/integrity') {
      return clone(mockOwnerFinanceIntegrity) as T;
    }
    if (url === '/api/owner/feature-gates') {
      return {
        success: true,
        gates: mockOwnerOverview.featureGates.map((g) => ({
          ...g,
          policy: 'Statically controlled via platform configuration (read-only in lab)',
        })),
        notices: { globalPolicy: 'All live financial switches remain statically guarded.' },
      } as T;
    }
    if (url === '/api/owner/security-health') {
      return {
        success: true,
        securityStatus: {
          databaseOwnerStatus: 'VERIFIED (MOCK)',
          ownerSnowflake: currentUser!.discordId,
          ownerUsername: currentUser!.username,
          activeSessions: 3,
          nodeEnv: 'mock-frontend-lab',
          rateLimiterWindowMinutes: 15,
        },
      } as T;
    }
    if (url === '/api/owner/backups') {
      return {
        success: true,
        rcloneStatus: { rcloneInstalled: false, remoteConfigured: false, remoteReachable: false, remoteName: 'mock', baseFolder: '/mock', remoteDatabasePath: '/mock/db', remoteStoragePath: '/mock/storage', configuredRemotes: [] },
        schedulerStatus: { enabled: false, intervalHours: 24, isRunning: false },
        snapshots: [],
      } as T;
    }
    if (url === '/api/owner/financial-config') {
      return {
        success: true,
        configs: {
          admin_usd_irt_rate: { key: 'admin_usd_irt_rate', value: '112000', unit: 'IRT', description: 'USD to IRT Rate' },
          incoming_irt_fee_rate: { key: 'incoming_irt_fee_rate', value: '0.015', unit: 'ratio', description: 'Incoming IRT Fee' },
          incoming_irt_quote_ttl_minutes: { key: 'incoming_irt_quote_ttl_minutes', value: '15', unit: 'minutes', description: 'Quote TTL' },
          irt_bank_name: { key: 'irt_bank_name', value: 'Demo Bank', unit: 'text', description: 'Bank Name' },
          irt_bank_card_holder: { key: 'irt_bank_card_holder', value: 'G4X Demo Clearing', unit: 'text', description: 'Card Holder' },
          irt_bank_card_number: { key: 'irt_bank_card_number', value: '0000-0000-0000-1122', unit: 'card', description: 'Card Number' },
          irt_bank_iban: { key: 'irt_bank_iban', value: 'IR000000000000000000000001', unit: 'iban', description: 'IBAN' },
          irt_payout_tuesday_cutoff_hour: { key: 'irt_payout_tuesday_cutoff_hour', value: '18', unit: 'hour', description: 'Tuesday Cutoff' },
        },
        advertiserRanks: [
          { rank: 'BRONZE', label: 'Bronze', basisPoints: 1499, percentageFormatted: '14.99%' },
          { rank: 'DIAMOND', label: 'Diamond', basisPoints: 899, percentageFormatted: '8.99%' },
        ],
        withdrawalDeductionPolicy: { fixedDeductionToman: 0, description: 'Mock policy' },
        auditTrail: [],
      } as T;
    }
    if (url === '/api/owner/wallets-ledgers') {
      return {
        success: true,
        summary: { totalWalletsV2: 6, totalLedgerEntries: mockStore.ledger.length, aggregateBalances: { availableUsd: '$1,250.00', reservedUsd: '$150.00', pendingEarningsUsd: '$350.00', totalLiabilitiesUsd: '$1,750.00' } },
        recentEntries: clone(mockStore.ledger).map((l: any) => ({ ...l, amountFormatted: l.amountUsd, accountType: 'AVAILABLE', relatedEntity: l.orderRef })),
        pagination: { page: 1, limit: 20, total: mockStore.ledger.length, totalPages: 1 },
      } as T;
    }
    if (url.startsWith('/api/owner/exchange/')) {
      if (url === '/api/owner/exchange/overview') {
        return {
          success: true,
          data: {
            gamesCount: mockExchangeCatalog.games.length,
            currenciesCount: mockExchangeCatalog.currencies.length,
            regionsCount: mockExchangeCatalog.regions.length,
            deliveryMethodsCount: mockExchangeCatalog.deliveryMethods.length,
            feeRulesCount: 1,
            activeGlobalRule: {
              id: 'rule-global-v1',
              scope: 'GLOBAL',
              gameId: null,
              currencyId: null,
              version: 1,
              buyerCommissionBps: 300,
              sellerCommissionBps: 200,
              paymentProcessingMode: 'WALLET_ESCROW',
              networkFeeMode: 'ABSORBED',
              minCommissionCents: 100,
              maxCommissionCents: null,
              isEnabled: true,
              effectiveFrom: '2026-01-01T00:00:00Z',
              createdByDiscordId: currentUser!.discordId,
              reason: 'Default global exchange fee tier',
              createdAt: '2026-01-01T00:00:00Z',
              updatedAt: '2026-01-01T00:00:00Z',
            },
          },
        } as T;
      }
      if (url === '/api/owner/exchange/games') {
        return { success: true, data: scenario === 'empty' ? [] : mockExchangeCatalog.games } as T;
      }
      if (url === '/api/owner/exchange/currencies') {
        return { success: true, data: scenario === 'empty' ? [] : mockExchangeCatalog.currencies } as T;
      }
      if (url === '/api/owner/exchange/regions') {
        return { success: true, data: scenario === 'empty' ? [] : mockExchangeCatalog.regions } as T;
      }
      if (url === '/api/owner/exchange/delivery-methods') {
        return { success: true, data: scenario === 'empty' ? [] : mockExchangeCatalog.deliveryMethods } as T;
      }
      if (url === '/api/owner/exchange/fee-rules') {
        return {
          success: true,
          data: scenario === 'empty' ? [] : [
            {
              id: 'rule-global-v1',
              scope: 'GLOBAL',
              gameId: null,
              currencyId: null,
              version: 1,
              buyerCommissionBps: 300,
              sellerCommissionBps: 200,
              paymentProcessingMode: 'WALLET_ESCROW',
              networkFeeMode: 'ABSORBED',
              minCommissionCents: 100,
              maxCommissionCents: null,
              isEnabled: true,
              effectiveFrom: '2026-01-01T00:00:00Z',
              createdByDiscordId: currentUser!.discordId,
              reason: 'Default global fee rule (mock)',
              createdAt: '2026-01-01T00:00:00Z',
              updatedAt: '2026-01-01T00:00:00Z',
            },
          ],
        } as T;
      }
      if (url === '/api/owner/exchange/audit-logs') {
        return { success: true, data: [] } as T;
      }
      return { success: true, data: {} } as T;
    }
  }

  // 12. Discord Commands (strictly blocks pure booster/member like production!)
  if (url === '/api/discord-commands') {
    if (!userHasRole('advertiser', 'exchanger', 'staff', 'manager', 'management', 'admin', 'owner')) {
      throw makeHttpError(403, '403 BOOSTER_RESTRICTED: Discord commands catalog is restricted to operational, advertiser, exchanger, and admin roles.');
    }
    return {
      ...clone(mockDiscordCommands),
      userRoles: currentUser!.roles,
      meta: {
        isOwner: userHasRole('owner'),
        isAdmin: userHasRole('admin'),
        isManager: userHasRole('manager', 'management'),
        isStaff: userHasRole('staff'),
        isAdvertiser: userHasRole('advertiser'),
        isExchanger: userHasRole('exchanger'),
      },
    } as T;
  }

  return {
    success: true,
    message: `[Mock API] Handled ${method} ${endpoint}`,
    data: {},
  } as T;
}
