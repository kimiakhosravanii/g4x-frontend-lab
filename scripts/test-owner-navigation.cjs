/**
 * scripts/test-owner-navigation.cjs
 *
 * TASK-001 Regression Test Suite for OwnerWorkspaceNavigation & OwnerPage Navigation:
 *  - Navigation inventory preservation (4 categories, exact 17 baseline OwnerTabs, no duplicates)
 *  - Default state: all accordion groups collapsed, Current Workspace indicator reflects activeTab
 *  - Accordion expansion & single-group exclusivity (opening one collapses the previous)
 *  - Accordion collapse without invoking onSelectTab or resetting workspace state
 *  - Active item synchronization, callback preservation, auto-collapse after item selection, and safe trigger focus restoration
 *  - Reopening group highlights active item and keeps all items interactive
 *  - Accessibility attributes (button triggers, aria-expanded, aria-controls/aria-labelledby, aria-hidden, hidden tabIndex=-1, visible tabIndex=0, aria-current="page")
 *  - OwnerPage integration: OwnerGate blocks Admin while Owner renders accordion navigation & syncs ?tab=... + defaultTab fallback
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
  location: { pathname: '/owner', search: '', port: '5173', href: 'http://localhost:5173/owner' },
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
  OWNER_NAVIGATION_GROUPS,
  findOwnerNavigationMatch,
} = require(path.resolve(__dirname, '../src/components/owner/navigation/ownerNavigationConfig'));
const { OwnerWorkspaceNavigation } = require(
  path.resolve(__dirname, '../src/components/owner/navigation/OwnerWorkspaceNavigation')
);
const { OwnerPage, VALID_OWNER_TABS } = require(path.resolve(__dirname, '../src/pages/OwnerPage'));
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

  await check('Navigation inventory preserves exact 4 categories and all 17 baseline OwnerTabs without duplicates', () => {
    assert.equal(OWNER_NAVIGATION_GROUPS.length, 4);
    assert.deepEqual(
      OWNER_NAVIGATION_GROUPS.map((g) => g.title),
      ['Operations', 'Finance & Treasury', 'Governance & Security', 'Platform & Recovery']
    );

    const allKeys = OWNER_NAVIGATION_GROUPS.flatMap((g) => g.items.map((item) => item.key));
    assert.equal(allKeys.length, 17, `Expected 17 navigation items, got ${allKeys.length}`);
    assert.equal(new Set(allKeys).size, 17, 'Duplicate navigation keys found');

    assert.equal(VALID_OWNER_TABS.length, 17);
    for (const tab of VALID_OWNER_TABS) {
      assert.ok(allKeys.includes(tab), `Missing OwnerTab '${tab}' in navigation config`);
      const match = findOwnerNavigationMatch(tab);
      assert.equal(match.item.key, tab);
    }

    assert.deepEqual(
      OWNER_NAVIGATION_GROUPS.find((g) => g.id === 'operations').items.map((i) => i.key),
      ['overview', 'orders', 'users', 'applications', 'games', 'discord']
    );
    assert.deepEqual(
      OWNER_NAVIGATION_GROUPS.find((g) => g.id === 'finance-treasury').items.map((i) => i.key),
      ['exchange', 'finance', 'deposits', 'withdrawals', 'config', 'ledgers']
    );
    assert.deepEqual(
      OWNER_NAVIGATION_GROUPS.find((g) => g.id === 'governance-security').items.map((i) => i.key),
      ['rules', 'gates', 'audit', 'security']
    );
    assert.deepEqual(
      OWNER_NAVIGATION_GROUPS.find((g) => g.id === 'platform-recovery').items.map((i) => i.key),
      ['backups']
    );
  });

  await check('Default collapsed state, semantic ARIA bindings, and non-focusable hidden items', async () => {
    const selectedCalls = [];
    let tree;
    await act(async () => {
      tree = create(
        React.createElement(OwnerWorkspaceNavigation, {
          activeTab: 'overview',
          onSelectTab: (tab) => selectedCalls.push(tab),
        })
      );
    });

    const root = tree.root;
    const triggers = findAllByTestIdPrefix(root, 'owner-nav-trigger-');
    assert.equal(triggers.length, 4);
    for (const trigger of triggers) {
      assert.equal(trigger.type, 'button');
      assert.equal(trigger.props.type, 'button');
      assert.equal(trigger.props['aria-expanded'], false);
      assert.ok(trigger.props['aria-controls']);
      const controlledRegion = root.find(
        (n) => n.props && n.props.id === trigger.props['aria-controls']
      );
      assert.equal(controlledRegion.props.role, 'region');
      assert.equal(controlledRegion.props['aria-labelledby'], trigger.props.id);
      assert.equal(controlledRegion.props['aria-hidden'], true);
    }

    const items = findAllByTestIdPrefix(root, 'owner-nav-item-');
    assert.equal(items.length, 17);
    for (const item of items) {
      assert.equal(item.props.tabIndex, -1, `Collapsed item ${item.props['data-testid']} must not be focusable`);
    }

    const activeBar = findByTestId(root, 'owner-nav-current-workspace');
    const barText = collectText(activeBar);
    assert(barText.includes('Current Workspace'));
    assert(barText.includes('Executive Overview'));
    assert(barText.includes('Operations'));
    assert.equal(selectedCalls.length, 0);

    await act(async () => tree.unmount());
  });

  await check('Single-group expansion and collapse without invoking onSelectTab', async () => {
    const selectedCalls = [];
    let tree;
    await act(async () => {
      tree = create(
        React.createElement(OwnerWorkspaceNavigation, {
          activeTab: 'overview',
          onSelectTab: (tab) => selectedCalls.push(tab),
        })
      );
    });

    const root = tree.root;

    // Expand Operations
    await act(async () => {
      findByTestId(root, 'owner-nav-trigger-operations').props.onClick();
    });
    assert.equal(findByTestId(root, 'owner-nav-trigger-operations').props['aria-expanded'], true);
    assert.equal(findByTestId(root, 'owner-nav-trigger-finance-treasury').props['aria-expanded'], false);
    assert.equal(findByTestId(root, 'owner-nav-item-orders').props.tabIndex, 0);
    assert.equal(findByTestId(root, 'owner-nav-item-finance').props.tabIndex, -1);
    assert.equal(selectedCalls.length, 0);

    // Expand Finance & Treasury -> auto-closes Operations
    await act(async () => {
      findByTestId(root, 'owner-nav-trigger-finance-treasury').props.onClick();
    });
    assert.equal(findByTestId(root, 'owner-nav-trigger-operations').props['aria-expanded'], false);
    assert.equal(findByTestId(root, 'owner-nav-trigger-finance-treasury').props['aria-expanded'], true);
    assert.equal(findByTestId(root, 'owner-nav-item-orders').props.tabIndex, -1);
    assert.equal(findByTestId(root, 'owner-nav-item-finance').props.tabIndex, 0);
    assert.equal(selectedCalls.length, 0);

    // Collapse Finance & Treasury by clicking trigger again
    await act(async () => {
      findByTestId(root, 'owner-nav-trigger-finance-treasury').props.onClick();
    });
    assert.equal(findByTestId(root, 'owner-nav-trigger-finance-treasury').props['aria-expanded'], false);
    assert.equal(findByTestId(root, 'owner-nav-item-finance').props.tabIndex, -1);
    assert.equal(selectedCalls.length, 0);

    await act(async () => tree.unmount());
  });

  await check('Item selection triggers callback, syncs active state, auto-collapses, restores focus safely, and keeps active item highlighted on reopen', async () => {
    const focusCalls = [];
    const Harness = () => {
      const [activeTab, setActiveTab] = React.useState('overview');
      return React.createElement(OwnerWorkspaceNavigation, {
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
                focusCalls.push({
                  testId: element.props['data-testid'],
                  opts,
                });
              },
            };
          }
          return null;
        },
      });
    });

    const root = tree.root;

    // Open Finance & Treasury and select Financial Management ('finance')
    await act(async () => {
      findByTestId(root, 'owner-nav-trigger-finance-treasury').props.onClick();
    });
    await act(async () => {
      findByTestId(root, 'owner-nav-item-finance').props.onClick();
    });

    // Accordion collapsed automatically
    assert.equal(findByTestId(root, 'owner-nav-trigger-finance-treasury').props['aria-expanded'], false);
    assert.equal(findByTestId(root, 'owner-nav-item-finance').props.tabIndex, -1);

    // Active indicator updated
    const activeBarText = collectText(findByTestId(root, 'owner-nav-current-workspace'));
    assert(activeBarText.includes('Financial Management'));
    assert(activeBarText.includes('Finance & Treasury'));

    // Group active highlight badge moved to Finance & Treasury
    assert(
      findByTestId(root, 'owner-nav-group-finance-treasury').props.className.includes('has-active')
    );
    assert(
      !findByTestId(root, 'owner-nav-group-operations').props.className.includes('has-active')
    );

    // Focus moved safely back to group trigger with preventScroll: true
    assert(
      focusCalls.some(
        (c) =>
          c.testId === 'owner-nav-trigger-finance-treasury' &&
          c.opts &&
          c.opts.preventScroll === true
      ),
      'Expected focus restoration onto the collapsed group trigger'
    );

    // Reopen group -> finance item highlighted with aria-current="page"
    await act(async () => {
      findByTestId(root, 'owner-nav-trigger-finance-treasury').props.onClick();
    });
    const financeItem = findByTestId(root, 'owner-nav-item-finance');
    assert.equal(financeItem.props['aria-current'], 'page');
    assert(financeItem.props.className.includes('is-active'));
    assert.equal(findByTestId(root, 'owner-nav-item-deposits').props['aria-current'], undefined);

    await act(async () => tree.unmount());
  });

  await check('OwnerPage enforces OwnerGate for Admin and renders accordion navigation + URL sync for Owner', async () => {
    // 1. Admin cannot bypass OwnerGate
    mockMgr.setActiveMockScenario('default');
    mockMgr.setActiveMockRole('admin');
    let tree;
    await act(async () => {
      tree = create(
        React.createElement(
          AuthProvider,
          null,
          React.createElement(
            MemoryRouter,
            { initialEntries: ['/owner?tab=finance'] },
            React.createElement(
              Routes,
              null,
              React.createElement(Route, {
                path: '/owner',
                element: React.createElement(OwnerPage),
              })
            )
          )
        )
      );
    });
    await act(async () => new Promise((r) => setTimeout(r, 40)));
    const adminText = collectText(tree.toJSON());
    assert(adminText.includes('OwnerGate Authorization Required'), 'Non-owner should see OwnerGate restriction');
    assert.equal(
      findAllByTestIdPrefix(tree.root, 'owner-nav-trigger-').length,
      0,
      'Non-owner must not render OwnerWorkspaceNavigation'
    );
    await act(async () => tree.unmount());

    // 2. Owner renders accordion navigation synchronized with ?tab=config
    mockMgr.setActiveMockRole('owner');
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
            { initialEntries: ['/owner?tab=config'] },
            React.createElement(
              Routes,
              null,
              React.createElement(Route, {
                path: '/owner',
                element: React.createElement(
                  React.Fragment,
                  null,
                  React.createElement(LocationProbe),
                  React.createElement(OwnerPage)
                ),
              })
            )
          )
        )
      );
    });
    await act(async () => new Promise((r) => setTimeout(r, 60)));

    const activeBar = findByTestId(tree.root, 'owner-nav-current-workspace');
    assert(collectText(activeBar).includes('Financial Configuration'));
    assert.equal(
      findByTestId(tree.root, 'owner-nav-trigger-finance-treasury').props['aria-expanded'],
      false
    );

    // Expand Governance & Security and click Rules & Policies -> updates ?tab=rules & collapses
    await act(async () => {
      findByTestId(tree.root, 'owner-nav-trigger-governance-security').props.onClick();
    });
    await act(async () => {
      findByTestId(tree.root, 'owner-nav-item-rules').props.onClick();
    });
    await act(async () => new Promise((r) => setTimeout(r, 40)));

    assert.equal(latestLocation.search, '?tab=rules');
    assert(
      collectText(findByTestId(tree.root, 'owner-nav-current-workspace')).includes('Rules & Policies')
    );
    assert.equal(
      findByTestId(tree.root, 'owner-nav-trigger-governance-security').props['aria-expanded'],
      false
    );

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
