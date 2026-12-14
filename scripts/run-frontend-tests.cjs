/**
 * scripts/run-frontend-tests.cjs
 *
 * Runs all offline frontend security, RBAC, and behavioral regression suites.
 */

const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const enUsPreload = path.join(root, 'scripts', 'en-us-locale-preload.cjs');

const suites = [
  { file: 'scripts/test-lab-security.cjs', preload: false },
  { file: 'scripts/test-finance-frontend-behavior.cjs', preload: true },
  { file: 'scripts/test-finance-accounts-frontend.cjs', preload: true },
  { file: 'scripts/test-finance-transactions-frontend.cjs', preload: true },
  { file: 'scripts/test-finance-final-frontend.cjs', preload: false },
  { file: 'scripts/test-exchange-frontend-behavior.cjs', preload: false },
  { file: 'scripts/test-native-admin.cjs', preload: false },
  { file: 'scripts/test-owner-navigation.cjs', preload: false },
  { file: 'scripts/test-admin-navigation.cjs', preload: false },
];

for (const suite of suites) {
  console.log(`\n=== Running ${suite.file} ===`);
  const args = suite.preload
    ? ['-r', enUsPreload, path.join(root, suite.file)]
    : [path.join(root, suite.file)];
  const res = spawnSync(process.execPath, args, {
    cwd: root,
    stdio: 'inherit',
  });
  if (res.status !== 0) {
    console.error(`\nFAILED: ${suite.file} (exit ${res.status})`);
    process.exit(res.status || 1);
  }
}

console.log(`\nALL ${suites.length} FRONTEND TEST SUITES PASSED`);
