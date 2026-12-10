# `tests/` — Frontend Unit & UI Verification Tests

This directory is reserved for future component-level unit and UI integration tests created during incremental UI/UX tasks.

Existing behavioral & security regression suites live in `../scripts/`:
- `scripts/test-lab-security.cjs` — Lab mode isolation, RBAC guards, Owner-only Treasury, KYC Review, and mock scenario verification
- `scripts/test-finance-frontend-behavior.cjs` — Owner Finance Center navigation & state isolation
- `scripts/test-finance-accounts-frontend.cjs` — Financial Accounts workspace & currency precision
- `scripts/test-finance-transactions-frontend.cjs` — Consolidated transactions & transfers
- `scripts/test-finance-final-frontend.cjs` — Advanced Accounting & Read-Only Integrity Inspector
- `scripts/test-exchange-frontend-behavior.cjs` — Exchange Marketplace & Trading Dashboard
- `scripts/test-native-admin.cjs` — Applications, Games & Channels admin workspaces

Run the complete test suite with:
```bash
npm test
```
