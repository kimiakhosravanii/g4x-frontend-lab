/**
 * scripts/test-lab-security.cjs
 *
 * Security, Mode Isolation, RBAC, and Mock Scenario Behavioral Suite
 * for g4x-frontend-lab. Runs completely offline without backend or DB.
 */

require('ts-node').register({
  transpileOnly: true,
  compilerOptions: {
    jsx: 'react-jsx',
    module: 'CommonJS',
    moduleResolution: 'node',
    esModuleInterop: true,
  },
});

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { act, create } = require('react-test-renderer');
const { MemoryRouter, Routes, Route } = require('react-router-dom');

// Minimal browser globals for React component tests in Node
const storageMap = new Map();
global.window = global.window || {
  confirm: () => true,
  alert: () => {},
  location: { pathname: '/', port: '5173', href: 'http://localhost:5173/' },
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => true,
  matchMedia: () => ({ matches: false }),
};
global.localStorage = {
  getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
  setItem: (k, v) => storageMap.set(k, String(v)),
  removeItem: (k) => storageMap.delete(k),
  clear: () => storageMap.clear(),
};
global.document = {
  title: 'G4X Community',
  activeElement: null,
  addEventListener: () => {},
  removeEventListener: () => {},
};
global.CustomEvent = class CustomEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.detail = init.detail;
  }
};

function collectText(node) {
  if (node == null) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(' ');
  if (node.children) return node.children.map(collectText).join(' ');
  return '';
}

const envMod = require('../src/config/env');
const mockMgr = require('../src/mock/mockManager');
const { AuthProvider, useAuth } = require('../src/hooks/useAuth');
const { DashboardLayout } = require('../src/components/layout/DashboardLayout');
const { WalletPage } = require('../src/pages/WalletPage');
const { KycReviewPage } = require('../src/pages/KycReviewPage');
const { SiteTreasuryCards } = require('../src/components/withdraw/SiteTreasuryCards');

let passed = 0;
async function check(name, fn) {
  await fn();
  passed += 1;
  console.log(`PASS ${name}`);
}

async function main() {
  // 1. Production & Integrated Mode Isolation
  await check('PROD build unconditionally disables mock mode and DevToolbar even if env asks for mock', () => {
    globalThis.__G4X_TEST_ENV__ = {
      PROD: true,
      DEV: false,
      VITE_APP_MODE: 'mock',
      VITE_ENABLE_DEV_TOOLBAR: 'true',
      VITE_API_BASE_URL: '',
    };
    const cfg = envMod.getFrontendEnvConfig();
    assert.equal(cfg.appMode, 'integrated');
    assert.equal(cfg.enableDevToolbar, false);
    assert.equal(envMod.isDevToolbarEnabled(), false);
    assert.equal(mockMgr.isMockModeActive(), false);
  });

  await check('Integrated dev mode disables mock transport and prefixes explicit API base URL', () => {
    globalThis.__G4X_TEST_ENV__ = {
      PROD: false,
      DEV: true,
      VITE_APP_MODE: 'integrated',
      VITE_ENABLE_DEV_TOOLBAR: 'false',
      VITE_API_BASE_URL: 'http://localhost:3000/',
    };
    assert.equal(envMod.isIntegratedMode(), true);
    assert.equal(mockMgr.isMockModeActive(), false);
    assert.equal(envMod.isDevToolbarEnabled(), false);
    assert.equal(envMod.resolveApiEndpoint('/api/me'), 'http://localhost:3000/api/me');
  });

  // Switch back to Mock dev mode for behavioral tests
  globalThis.__G4X_TEST_ENV__ = {
    PROD: false,
    DEV: true,
    VITE_APP_MODE: 'mock',
    VITE_ENABLE_DEV_TOOLBAR: 'true',
    VITE_API_BASE_URL: '',
  };

  await check('No production domain (g4x.online) exists in config, hooks, services, mock, or vite.config.mts', () => {
    const filesToScan = [path.join(process.cwd(), 'vite.config.mts')];
    const walk = (dir) => {
      if (!fs.existsSync(dir)) return;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx|js|css|html)$/.test(entry.name)) filesToScan.push(full);
      }
    };
    for (const sub of ['config', 'hooks', 'services', 'mock']) {
      walk(path.join(process.cwd(), 'src', sub));
    }
    for (const file of filesToScan) {
      const content = fs.readFileSync(file, 'utf8');
      assert(!content.includes('g4x.online'), `Unexpected production URL in ${file}`);
    }
  });

  // 2. Mock Transport Authorization Rules
  await check('Guest unauthenticated session receives 401 on /api/me and /api/wallet/overview', async () => {
    mockMgr.setActiveMockRole('guest');
    mockMgr.setActiveMockScenario('default');
    await assert.rejects(() => mockMgr.handleMockRequest('/api/me'), (err) => err.status === 401);
    await assert.rejects(() => mockMgr.handleMockRequest('/api/wallet/overview'), (err) => err.status === 401);
  });

  await check('Non-owner roles are denied /api/owner/* and never receive siteTreasury', async () => {
    for (const role of ['admin', 'management', 'staff', 'booster', 'advertiser', 'exchanger', 'member']) {
      mockMgr.setActiveMockRole(role);
      await assert.rejects(
        () => mockMgr.handleMockRequest('/api/owner/overview'),
        (err) => err.status === 403,
        `Expected 403 for ${role} on /api/owner/overview`
      );
      const wd = await mockMgr.handleMockRequest('/api/withdrawals/overview');
      assert.equal(wd.isOwner, false);
      assert.equal(wd.siteTreasury, undefined);
    }
    mockMgr.setActiveMockRole('owner');
    const ownerWd = await mockMgr.handleMockRequest('/api/withdrawals/overview');
    assert.equal(ownerWd.isOwner, true);
    assert.ok(ownerWd.siteTreasury && ownerWd.siteTreasury.isOwner);
  });

  await check('KYC Review endpoints strictly enforce owner/admin/management roles', async () => {
    for (const denied of ['staff', 'booster', 'advertiser', 'exchanger', 'member']) {
      mockMgr.setActiveMockRole(denied);
      await assert.rejects(
        () => mockMgr.handleMockRequest('/api/management/kyc/applications'),
        (err) => err.status === 403
      );
    }
    for (const allowed of ['owner', 'admin', 'management']) {
      mockMgr.setActiveMockRole(allowed);
      const res = await mockMgr.handleMockRequest('/api/management/kyc/applications');
      assert.equal(res.success, true);
      assert(Array.isArray(res.applications));
    }
  });

  await check('Discord Commands blocks pure booster/member with 403 and allows operational roles', async () => {
    mockMgr.setActiveMockRole('booster');
    await assert.rejects(() => mockMgr.handleMockRequest('/api/discord-commands'), (err) => err.status === 403);
    mockMgr.setActiveMockRole('advertiser');
    const res = await mockMgr.handleMockRequest('/api/discord-commands');
    assert.equal(res.success, true);
    assert(res.commands.length > 0);
  });

  await check('Mock scenarios (empty, error, forbidden) and resetMockState work deterministically', async () => {
    mockMgr.setActiveMockRole('owner');
    mockMgr.setActiveMockScenario('empty');
    const emptyDash = await mockMgr.handleMockRequest('/api/dashboard/overview');
    assert.equal(emptyDash.activeOrders.length, 0);
    assert.equal(emptyDash.counts.activeOrdersCount, 0);

    mockMgr.setActiveMockScenario('error');
    await assert.rejects(() => mockMgr.handleMockRequest('/api/dashboard/overview'), (err) => err.status === 500);

    mockMgr.setActiveMockScenario('forbidden');
    await assert.rejects(() => mockMgr.handleMockRequest('/api/dashboard/overview'), (err) => err.status === 403);

    mockMgr.setActiveMockScenario('default');
    await mockMgr.handleMockRequest('/api/wallet/deposits/irt', {
      method: 'POST',
      body: JSON.stringify({ targetUsdCents: 12300, expectedTotalIrt: 13776000 }),
    });
    const afterDeposit = await mockMgr.handleMockRequest('/api/wallet/deposits/history');
    assert.equal(afterDeposit.deposits.length, 3);
    mockMgr.resetMockState();
    const afterReset = await mockMgr.handleMockRequest('/api/wallet/deposits/history');
    assert.equal(afterReset.deposits.length, 2);
  });

  await check('Extended scenarios (unauthenticated, kyc_*, wallet_*) and custom roles work deterministically', async () => {
    mockMgr.setActiveMockRole('owner');
    mockMgr.setActiveMockScenario('unauthenticated');
    await assert.rejects(() => mockMgr.handleMockRequest('/api/me'), (err) => err.status === 401);

    mockMgr.setActiveMockScenario('kyc_pending');
    assert.equal((await mockMgr.handleMockRequest('/api/profile/kyc')).status, 'pending');
    mockMgr.setActiveMockScenario('kyc_rejected');
    assert.equal((await mockMgr.handleMockRequest('/api/profile/kyc')).status, 'rejected');
    mockMgr.setActiveMockScenario('kyc_approved');
    assert.equal((await mockMgr.handleMockRequest('/api/profile/kyc')).status, 'verified');

    mockMgr.setActiveMockScenario('wallet_zero');
    assert.equal((await mockMgr.handleMockRequest('/api/wallet/overview')).wallet.availableCents, 0);
    mockMgr.setActiveMockScenario('wallet_populated');
    assert.equal((await mockMgr.handleMockRequest('/api/wallet/overview')).wallet.availableCents, 485000);

    mockMgr.setActiveMockScenario('default');
    mockMgr.setCustomMockSession(['booster', 'staff']);
    const me = await mockMgr.handleMockRequest('/api/me');
    assert.deepEqual(me.roles, ['booster', 'staff']);
    await assert.rejects(() => mockMgr.handleMockRequest('/api/owner/overview'), (err) => err.status === 403);
    await assert.rejects(() => mockMgr.handleMockRequest('/api/management/kyc/applications'), (err) => err.status === 403);

    mockMgr.setActiveMockRole('owner');
    const exOwner = await mockMgr.handleMockRequest('/api/owner/exchange/overview');
    assert.equal(exOwner.success, true);
    assert.ok(exOwner.data && typeof exOwner.data.gamesCount === 'number');
    const tradeRes = await mockMgr.handleMockRequest('/api/exchange/trades/TRD-501');
    assert.equal(tradeRes.trade.tradeCode, 'TRD-501');
    const txRes = await mockMgr.handleMockRequest('/api/exchange/transactions/TRD-501');
    assert.equal(txRes.transaction.tradeCode, 'TRD-501');
  });

  // 3. Real React Component Guard Tests
  await check('DashboardLayout redirects guest to /dev/login in mock mode and blocks in integrated mode', async () => {
    mockMgr.setActiveMockRole('guest');
    mockMgr.setActiveMockScenario('default');
    let tree;
    await act(async () => {
      tree = create(
        React.createElement(
          AuthProvider,
          null,
          React.createElement(
            MemoryRouter,
            { initialEntries: ['/dashboard'] },
            React.createElement(
              Routes,
              null,
              React.createElement(
                Route,
                { element: React.createElement(DashboardLayout) },
                React.createElement(Route, {
                  path: '/dashboard',
                  element: React.createElement('div', null, 'SECRET_DASHBOARD_BODY'),
                })
              ),
              React.createElement(Route, {
                path: '/dev/login',
                element: React.createElement('div', null, 'DEV_LOGIN_REDIRECT_LANDED'),
              })
            )
          )
        )
      );
    });
    await act(async () => new Promise((r) => setTimeout(r, 40)));
    const mockTxt = collectText(tree.toJSON());
    assert(mockTxt.includes('DEV_LOGIN_REDIRECT_LANDED'));
    assert(!mockTxt.includes('SECRET_DASHBOARD_BODY'));
    await act(async () => tree.unmount());

    // Integrated mode renders Authentication Required instead of /dev/login
    const prevEnv = globalThis.__G4X_TEST_ENV__;
    globalThis.__G4X_TEST_ENV__ = {
      PROD: true,
      DEV: false,
      VITE_APP_MODE: 'integrated',
      VITE_ENABLE_DEV_TOOLBAR: 'false',
      VITE_API_BASE_URL: 'http://localhost:3000',
    };
    const origFetch = global.fetch;
    global.fetch = async () => ({
      ok: false,
      status: 401,
      headers: { get: () => 'application/json' },
      json: async () => ({ error: 'Unauthorized' }),
    });
    try {
      await act(async () => {
        tree = create(
          React.createElement(
            AuthProvider,
            null,
            React.createElement(
              MemoryRouter,
              { initialEntries: ['/dashboard'] },
              React.createElement(
                Routes,
                null,
                React.createElement(
                  Route,
                  { element: React.createElement(DashboardLayout) },
                  React.createElement(Route, {
                    path: '/dashboard',
                    element: React.createElement('div', null, 'SECRET_DASHBOARD_BODY'),
                  })
                )
              )
            )
          )
        );
      });
      await act(async () => new Promise((r) => setTimeout(r, 40)));
      const prodTxt = collectText(tree.toJSON());
      assert(prodTxt.includes('Authentication Required'));
      assert(!prodTxt.includes('SECRET_DASHBOARD_BODY'));
      await act(async () => tree.unmount());
    } finally {
      global.fetch = origFetch;
      globalThis.__G4X_TEST_ENV__ = prevEnv;
    }
  });

  await check('WalletPage enforces WALLET_ROLES and Booster deposit lock', async () => {
    // Plain member -> Access Denied
    mockMgr.setActiveMockRole('member');
    let tree;
    await act(async () => {
      tree = create(
        React.createElement(
          AuthProvider,
          null,
          React.createElement(MemoryRouter, null, React.createElement(WalletPage))
        )
      );
    });
    await act(async () => new Promise((r) => setTimeout(r, 80)));
    assert(collectText(tree.toJSON()).includes('Access Denied'));
    await act(async () => tree.unmount());

    // Pure booster -> Deposit lock notice
    mockMgr.setActiveMockRole('booster');
    await act(async () => {
      tree = create(
        React.createElement(
          AuthProvider,
          null,
          React.createElement(MemoryRouter, null, React.createElement(WalletPage))
        )
      );
    });
    await act(async () => new Promise((r) => setTimeout(r, 80)));
    assert(collectText(tree.toJSON()).includes('Wallet Deposits Locked for Booster Accounts'));
    await act(async () => tree.unmount());
  });

  await check('KycReviewPage denies booster/staff and allows management', async () => {
    mockMgr.setActiveMockRole('staff');
    let tree;
    await act(async () => {
      tree = create(
        React.createElement(
          AuthProvider,
          null,
          React.createElement(MemoryRouter, null, React.createElement(KycReviewPage))
        )
      );
    });
    await act(async () => new Promise((r) => setTimeout(r, 80)));
    assert(collectText(tree.toJSON()).includes('Restricted'));
    await act(async () => tree.unmount());

    mockMgr.setActiveMockRole('management');
    await act(async () => {
      tree = create(
        React.createElement(
          AuthProvider,
          null,
          React.createElement(MemoryRouter, null, React.createElement(KycReviewPage))
        )
      );
    });
    await act(async () => new Promise((r) => setTimeout(r, 80)));
    assert(collectText(tree.toJSON()).includes('applicant_pilot_demo'));
    await act(async () => tree.unmount());
  });

  await check('SiteTreasuryCards renders null for non-owner even if treasury prop is passed', async () => {
    mockMgr.setActiveMockRole('admin');
    const fakeTreasury = {
      siteOrderRevenueUsd: '$100.00',
      siteOrderRevenueCents: 10000,
      siteGrossVolumeUsd: '$200.00',
      siteGrossVolumeCents: 20000,
      siteUsdtBalance: '50.00 USDT',
      siteIrtBalance: 1000000,
      settlementNeeded: { totalUsd: '$0.00', totalUsdCents: 0, usdtNeeded: '0', irtNeeded: 0, pendingCount: 0 },
      isOwner: true,
    };
    let tree;
    await act(async () => {
      tree = create(
        React.createElement(
          AuthProvider,
          null,
          React.createElement(SiteTreasuryCards, { treasury: fakeTreasury, onRefresh: () => {} })
        )
      );
    });
    assert.equal(tree.toJSON(), null);
    await act(async () => tree.unmount());
  });

  await check('Production dist bundle excludes DevLoginPage, DevToolbar, and mock transport', () => {
    const distDir = path.join(process.cwd(), 'dist', 'assets');
    if (!fs.existsSync(distDir)) {
      throw new Error('dist/assets missing — run npm run build before verifying production bundle isolation');
    }
    const bundleFiles = fs.readdirSync(distDir).filter((f) => f.endsWith('.js'));
    assert(bundleFiles.length > 0, 'Expected at least one built JS asset');
    const forbiddenTokens = [
      'G4X Frontend Lab Toolbar',
      'G4X Development Role Simulator',
      'handleMockRequest',
      'g4x_owner_demo',
      'Mock Transport invoked outside mock mode',
    ];
    for (const file of bundleFiles) {
      const content = fs.readFileSync(path.join(distDir, file), 'utf8');
      for (const token of forbiddenTokens) {
        assert(!content.includes(token), `Production bundle ${file} leaked dev/mock token: ${token}`);
      }
    }
  });

  console.log(`\nALL LAB SECURITY CHECKS PASSED (${passed}/${passed})`);
}

main().catch((err) => {
  console.error('LAB SECURITY TEST FAILED:', err);
  process.exitCode = 1;
});
