/**
 * scripts/test-admin-navigation.cjs
 *
 * Regression Test Suite for AdminWorkspaceNavigation & AdminPage Accordion Navigation:
 *  - Navigation inventory preservation (3 categories, exact 11 baseline AdminTabs, no duplicates)
 *  - Default state: all accordion groups collapsed, Current Workspace indicator reflects activeTab
 *  - Single-group expansion & collapse without invoking onSelectTab
 *  - Item selection triggers callback, syncs active state, auto-collapses, restores focus safely, highlights active item on reopen
 *  - AdminPage enforces admin/manager/owner guard and renders accordion navigation + URL sync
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
const path = require('node:path');
const React = require('react');
const { act, create } = require('react-test-renderer');
const { MemoryRouter, Routes, Route, useLocation } = require('react-router-dom');

const storageMap = new Map();
global.window = global.window || {
  confirm: () => true,
  alert: () => {},
  location: { pathname: '/admin', search: '', port: '5173', href: 'http://localhost:5173/admin' },
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => true,
  matchMedia: () => ({ matches: false }),
  requestAnimationFrame: (cb) => {
    cb();
    return 1;
  },
};
global.localStorage = global.localStorage || {
  getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
  setItem: (k, v) => storageMap.set(k, String(v)),
  removeItem: (k) => storageMap.delete(k),
  clear: () => storageMap.clear(),
};
global.document = global.document || {
  title: 'G4X Community',
  activeElement: null,
  addEventListener: () => {},
  removeEventListener: () => {},
};
global.CustomEvent = global.CustomEvent || class CustomEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.detail = init.detail;
  }
};

globalThis.__G4X_TEST_ENV__ = {
  PROD: false,
  DEV: true,
  VITE_APP_MODE: 'mock',
  VITE_ENABLE_DEV_TOOLBAR: 'true',
  VITE_API_BASE_URL: '',
};

const {
  ADMIN_NAVIGATION_GROUPS,
  findAdminNavigationMatch,
} = require(path.resolve(__dirname, '../src/components/admin/navigation/adminNavigationConfig'));
const { AdminWorkspaceNavigation } = require(
  path.resolve(__dirname, '../src/components/admin/navigation/AdminWorkspaceNavigation')
);
const { AdminPage, VALID_ADMIN_TABS } = require(path.resolve(__dirname, '../src/pages/AdminPage'));
const { AuthProvider } = require(path.resolve(__dirname, '../src/hooks/useAuth'));
const mockMgr = require(path.resolve(__dirname, '../src/mock/mockManager'));

function collectText(node) {
  if (node == null) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(collectText).join(' ');
  if (node.children) return node.children.map(collectText).join(' ');
  return '';
}

function findByTestId(root, testId) {
  return root.find((inst) => inst.props && inst.props['data-testid'] === testId);
}

function findAllByTestIdPrefix(root, prefix) {
  return root.findAll(
    (inst) =>
      inst.props &&
      typeof inst.props['data-testid'] === 'string' &&
      inst.props['data-testid'].startsWith(prefix)
  );
}

async function run() {
  let passed = 0;
  let failed = 0;

  async function check(name, fn) {
    try {
      await fn();
      console.log(`PASS ${name}`);
      passed++;
    } catch (err) {
      console.error(`FAIL ${name}:`, err && err.stack ? err.stack : err);
      failed++;
    }
  }

  await check('Admin navigation inventory preserves 3 categories and all 11 baseline AdminTabs without duplicates', () => {
    assert.equal(ADMIN_NAVIGATION_GROUPS.length, 3);
    assert.deepEqual(
      ADMIN_NAVIGATION_GROUPS.map((g) => g.title),
      ['Operations', 'Financial Queues & Exchange', 'Governance & Access']
    );

    const allKeys = ADMIN_NAVIGATION_GROUPS.flatMap((g) => g.items.map((item) => item.key));
    assert.equal(allKeys.length, 11, `Expected 11 navigation items, got ${allKeys.length}`);
    assert.equal(new Set(allKeys).size, 11, 'Duplicate navigation keys found');

    assert.equal(VALID_ADMIN_TABS.length, 11);
    for (const tab of VALID_ADMIN_TABS) {
      assert.ok(allKeys.includes(tab), `Missing AdminTab '${tab}' in navigation config`);
      assert.equal(findAdminNavigationMatch(tab).item.key, tab);
    }
  });

  await check('Default collapsed state, semantic ARIA bindings, and non-focusable hidden items', async () => {
    const selectedCalls = [];
    let tree;
    await act(async () => {
      tree = create(
        React.createElement(AdminWorkspaceNavigation, {
          activeTab: 'overview',
          onSelectTab: (tab) => selectedCalls.push(tab),
        })
      );
    });

    const root = tree.root;
    const triggers = findAllByTestIdPrefix(root, 'admin-nav-trigger-');
    assert.equal(triggers.length, 3);
    for (const trigger of triggers) {
      assert.equal(trigger.type, 'button');
      assert.equal(trigger.props['aria-expanded'], false);
      const controlledRegion = root.find(
        (n) => n.props && n.props.id === trigger.props['aria-controls']
      );
      assert.equal(controlledRegion.props.role, 'region');
      assert.equal(controlledRegion.props['aria-hidden'], true);
    }

    const items = findAllByTestIdPrefix(root, 'admin-nav-item-');
    assert.equal(items.length, 11);
    for (const item of items) {
      assert.equal(item.props.tabIndex, -1);
    }

    const activeBarText = collectText(findByTestId(root, 'admin-nav-current-workspace'));
    assert(activeBarText.includes('Current Workspace'));
    assert(activeBarText.includes('Overview & KPIs'));
    assert(activeBarText.includes('Operations'));
    assert.equal(selectedCalls.length, 0);

    await act(async () => tree.unmount());
  });

  await check('Single-group expansion and collapse without invoking onSelectTab', async () => {
    const selectedCalls = [];
    let tree;
    await act(async () => {
      tree = create(
        React.createElement(AdminWorkspaceNavigation, {
          activeTab: 'overview',
          onSelectTab: (tab) => selectedCalls.push(tab),
        })
      );
    });

    const root = tree.root;

    await act(async () => {
      findByTestId(root, 'admin-nav-trigger-operations').props.onClick();
    });
    assert.equal(findByTestId(root, 'admin-nav-trigger-operations').props['aria-expanded'], true);
    assert.equal(findByTestId(root, 'admin-nav-item-orders').props.tabIndex, 0);

    await act(async () => {
      findByTestId(root, 'admin-nav-trigger-finance-exchange').props.onClick();
    });
    assert.equal(findByTestId(root, 'admin-nav-trigger-operations').props['aria-expanded'], false);
    assert.equal(findByTestId(root, 'admin-nav-trigger-finance-exchange').props['aria-expanded'], true);
    assert.equal(findByTestId(root, 'admin-nav-item-orders').props.tabIndex, -1);
    assert.equal(findByTestId(root, 'admin-nav-item-deposits').props.tabIndex, 0);

    await act(async () => {
      findByTestId(root, 'admin-nav-trigger-finance-exchange').props.onClick();
    });
    assert.equal(findByTestId(root, 'admin-nav-trigger-finance-exchange').props['aria-expanded'], false);
    assert.equal(selectedCalls.length, 0);

    await act(async () => tree.unmount());
  });

  await check('Item selection triggers callback, syncs active state, auto-collapses, restores focus safely, and highlights on reopen', async () => {
    const focusCalls = [];
    const Harness = () => {
      const [activeTab, setActiveTab] = React.useState('overview');
      return React.createElement(AdminWorkspaceNavigation, {
        activeTab,
        onSelectTab: setActiveTab,
      });
    };

    let tree;
    await act(async () => {
      tree = create(React.createElement(Harness), {
        createNodeMock: (element) => {
          if (element.type === 'button') {
            return {
              focus: (opts) => {
                focusCalls.push({ testId: element.props['data-testid'], opts });
              },
            };
          }
          return null;
        },
      });
    });

    const root = tree.root;
    await act(async () => {
      findByTestId(root, 'admin-nav-trigger-finance-exchange').props.onClick();
    });
    await act(async () => {
      findByTestId(root, 'admin-nav-item-deposits').props.onClick();
    });

    assert.equal(findByTestId(root, 'admin-nav-trigger-finance-exchange').props['aria-expanded'], false);
    const activeBarText = collectText(findByTestId(root, 'admin-nav-current-workspace'));
    assert(activeBarText.includes('Manual IRT Deposits'));
    assert(activeBarText.includes('Financial Queues & Exchange'));
    assert(
      focusCalls.some(
        (c) => c.testId === 'admin-nav-trigger-finance-exchange' && c.opts && c.opts.preventScroll === true
      )
    );

    await act(async () => {
      findByTestId(root, 'admin-nav-trigger-finance-exchange').props.onClick();
    });
    assert.equal(findByTestId(root, 'admin-nav-item-deposits').props['aria-current'], 'page');

    await act(async () => tree.unmount());
  });

  await check('AdminPage enforces role access for Booster and renders accordion + URL sync for Admin', async () => {
    mockMgr.setActiveMockScenario('default');
    mockMgr.setActiveMockRole('booster');
    let tree;
    await act(async () => {
      tree = create(
        React.createElement(
          AuthProvider,
          null,
          React.createElement(
            MemoryRouter,
            { initialEntries: ['/admin'] },
            React.createElement(Routes, null, React.createElement(Route, { path: '/admin', element: React.createElement(AdminPage) }))
          )
        )
      );
    });
    await act(async () => new Promise((r) => setTimeout(r, 40)));
    assert(collectText(tree.toJSON()).includes('Access Denied: Administrative Privilege Required'));
    assert.equal(findAllByTestIdPrefix(tree.root, 'admin-nav-trigger-').length, 0);
    await act(async () => tree.unmount());

    mockMgr.setActiveMockRole('admin');
    let latestLocation = null;
    const LocationProbe = () => {
      latestLocation = useLocation();
      return null;
    };
    await act(async () => {
      tree = create(
        React.createElement(
          AuthProvider,
          null,
          React.createElement(
            MemoryRouter,
            { initialEntries: ['/admin?tab=deposits'] },
            React.createElement(
              Routes,
              null,
              React.createElement(Route, {
                path: '/admin',
                element: React.createElement(React.Fragment, null, React.createElement(LocationProbe), React.createElement(AdminPage)),
              })
            )
          )
        )
      );
    });
    await act(async () => new Promise((r) => setTimeout(r, 60)));
    assert(collectText(findByTestId(tree.root, 'admin-nav-current-workspace')).includes('Manual IRT Deposits'));

    await act(async () => {
      findByTestId(tree.root, 'admin-nav-trigger-governance-access').props.onClick();
    });
    await act(async () => {
      findByTestId(tree.root, 'admin-nav-item-roles').props.onClick();
    });
    await act(async () => new Promise((r) => setTimeout(r, 40)));

    assert.equal(latestLocation.search, '?tab=roles');
    assert(collectText(findByTestId(tree.root, 'admin-nav-current-workspace')).includes('Role & Permissions'));
    assert.equal(findByTestId(tree.root, 'admin-nav-trigger-governance-access').props['aria-expanded'], false);

    mockMgr.resetMockState();
    await act(async () => tree.unmount());
  });

  console.log(`\nSummary: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
