import type { User } from '../types/auth';
import type { MockRoleKey } from './mockProfiles';

export type DevRouteCategory =
  | 'Public'
  | 'Dashboard'
  | 'Orders'
  | 'Wallet'
  | 'Withdraw'
  | 'Profile'
  | 'Settings'
  | 'Advertiser'
  | 'Exchange'
  | 'Staff'
  | 'Management'
  | 'KYC'
  | 'Admin'
  | 'Owner'
  | 'Finance';

export interface DevRouteItem {
  path: string;
  label: string;
  category: DevRouteCategory;
  requiredRoles: 'public' | 'authenticated' | string[];
  permissionSummary: string;
  recommendedRole: MockRoleKey;
}

/**
 * Authoritative route catalog derived directly from src/App.tsx and page guards.
 * Dynamic routes are pre-populated with valid mock entity IDs from mockManager.ts.
 */
export const DEV_ROUTE_CATALOG: DevRouteItem[] = [
  // Public
  { path: '/', label: 'Landing Page', category: 'Public', requiredRoles: 'public', permissionSummary: 'Public access (all roles + guest)', recommendedRole: 'guest' },
  { path: '/rules', label: 'Rules & Policies', category: 'Public', requiredRoles: 'public', permissionSummary: 'Public access (all roles + guest)', recommendedRole: 'guest' },
  { path: '/privacy', label: 'Privacy Policy', category: 'Public', requiredRoles: 'public', permissionSummary: 'Public access (all roles + guest)', recommendedRole: 'guest' },
  { path: '/dev/login', label: 'Dev Role Login', category: 'Public', requiredRoles: 'public', permissionSummary: 'Dev-only mock session entry', recommendedRole: 'guest' },

  // Dashboard & Member
  { path: '/dashboard', label: 'Member Dashboard', category: 'Dashboard', requiredRoles: 'authenticated', permissionSummary: 'Any authenticated user', recommendedRole: 'booster' },
  { path: '/wallet', label: 'Unified Wallet & Deposits', category: 'Wallet', requiredRoles: ['advertiser', 'exchanger', 'booster', 'pilot', 'staff', 'manager', 'management', 'admin', 'owner'], permissionSummary: 'Wallet roles (Booster deposits locked)', recommendedRole: 'advertiser' },
  { path: '/withdraw', label: 'Withdrawals & Payouts', category: 'Withdraw', requiredRoles: 'authenticated', permissionSummary: 'Authenticated (Site Treasury Owner-only)', recommendedRole: 'owner' },

  // Profile & Settings
  { path: '/profile', label: 'User Profile & Roster', category: 'Profile', requiredRoles: 'authenticated', permissionSummary: 'Any authenticated user', recommendedRole: 'booster' },
  { path: '/profile/kyc', label: 'My KYC Verification', category: 'Profile', requiredRoles: 'authenticated', permissionSummary: 'Any authenticated user', recommendedRole: 'member' },
  { path: '/booster/settings', label: 'Booster Hub & Settings', category: 'Settings', requiredRoles: 'authenticated', permissionSummary: 'Any authenticated user', recommendedRole: 'booster' },
  { path: '/settings', label: 'Settings Alias', category: 'Settings', requiredRoles: 'authenticated', permissionSummary: 'Any authenticated user', recommendedRole: 'booster' },
  { path: '/discord-commands', label: 'Discord Commands Guide', category: 'Settings', requiredRoles: ['advertiser', 'exchanger', 'staff', 'manager', 'management', 'admin', 'owner'], permissionSummary: 'Operational / Partner roles (403 for pure booster/member)', recommendedRole: 'advertiser' },

  // Advertiser
  { path: '/advertiser', label: 'Advertiser Portal', category: 'Advertiser', requiredRoles: ['advertiser', 'admin', 'owner', 'staff', 'manager', 'management'], permissionSummary: 'advertiser, staff, management, admin, owner', recommendedRole: 'advertiser' },

  // Exchange Marketplace
  { path: '/exchange', label: 'Exchange Overview', category: 'Exchange', requiredRoles: 'authenticated', permissionSummary: 'Authenticated users', recommendedRole: 'exchanger' },
  { path: '/exchange/dashboard', label: 'Exchange Trading Dashboard', category: 'Exchange', requiredRoles: 'authenticated', permissionSummary: 'Authenticated (Buy orders: exchanger/admin/owner)', recommendedRole: 'exchanger' },
  { path: '/exchange/orders/order-ex-101', label: 'Exchange Buy Order Detail', category: 'Exchange', requiredRoles: 'authenticated', permissionSummary: 'Authenticated (mock ID: order-ex-101)', recommendedRole: 'exchanger' },
  { path: '/exchange/trades/TRD-501', label: 'Exchange Trade & Escrow Detail', category: 'Exchange', requiredRoles: 'authenticated', permissionSummary: 'Trade participant / staff / admin / owner', recommendedRole: 'exchanger' },
  { path: '/exchange/transactions/TRD-501', label: 'Exchange Transaction Receipt', category: 'Exchange', requiredRoles: 'authenticated', permissionSummary: 'Trade participant / staff / admin / owner', recommendedRole: 'exchanger' },

  // Orders & Staff & Management & KYC
  { path: '/orders', label: 'Order Management Workspace', category: 'Orders', requiredRoles: ['staff', 'manager', 'management', 'admin', 'owner'], permissionSummary: 'staff (read-only), manager, management, admin, owner', recommendedRole: 'management' },
  { path: '/staff', label: 'Staff Operations Portal', category: 'Staff', requiredRoles: ['staff', 'manager', 'management', 'admin', 'owner'], permissionSummary: 'staff, manager, management, admin, owner', recommendedRole: 'staff' },
  { path: '/management', label: 'Management Portal Overview', category: 'Management', requiredRoles: ['manager', 'management', 'admin', 'owner'], permissionSummary: 'manager, management, admin, owner', recommendedRole: 'management' },
  { path: '/management/orders', label: 'Management Orders Tab', category: 'Management', requiredRoles: ['manager', 'management', 'admin', 'owner'], permissionSummary: 'manager, management, admin, owner', recommendedRole: 'management' },
  { path: '/management/applications', label: 'Management Applications', category: 'Management', requiredRoles: ['manager', 'management', 'admin', 'owner'], permissionSummary: 'manager, management, admin, owner', recommendedRole: 'management' },
  { path: '/KYCreview', label: 'KYC Review Queue', category: 'KYC', requiredRoles: ['owner', 'admin', 'manager'], permissionSummary: 'owner, admin, manager (staff/booster denied)', recommendedRole: 'admin' },

  // Admin Portal
  { path: '/admin', label: 'Admin Operations Overview', category: 'Admin', requiredRoles: ['admin', 'manager', 'management', 'owner'], permissionSummary: 'admin, manager, management, owner', recommendedRole: 'admin' },
  { path: '/admin?tab=orders', label: 'Admin Order Workspace', category: 'Admin', requiredRoles: ['admin', 'manager', 'management', 'owner'], permissionSummary: 'admin, manager, management, owner', recommendedRole: 'admin' },
  { path: '/admin?tab=users', label: 'Admin User Management', category: 'Admin', requiredRoles: ['admin', 'manager', 'management', 'owner'], permissionSummary: 'admin, manager, management, owner', recommendedRole: 'admin' },
  { path: '/admin?tab=deposits', label: 'Admin Manual IRT Deposits', category: 'Admin', requiredRoles: ['admin', 'manager', 'management', 'owner'], permissionSummary: 'admin, manager, management, owner', recommendedRole: 'admin' },
  { path: '/admin?tab=withdrawals', label: 'Admin Withdrawal Queue', category: 'Admin', requiredRoles: ['admin', 'manager', 'management', 'owner'], permissionSummary: 'admin, manager, management, owner', recommendedRole: 'admin' },
  { path: '/admin?tab=exchange', label: 'Admin Exchange Oversight', category: 'Admin', requiredRoles: ['admin', 'manager', 'management', 'owner'], permissionSummary: 'admin, manager, management, owner', recommendedRole: 'admin' },
  { path: '/admin/applications', label: 'Admin Applications', category: 'Admin', requiredRoles: ['admin', 'manager', 'management', 'owner'], permissionSummary: 'admin, manager, management, owner', recommendedRole: 'admin' },
  { path: '/admin/games', label: 'Admin Game Registry', category: 'Admin', requiredRoles: ['admin', 'manager', 'management', 'owner'], permissionSummary: 'admin, manager, management, owner', recommendedRole: 'admin' },
  { path: '/admin/discord', label: 'Admin Discord Channels', category: 'Admin', requiredRoles: ['admin', 'manager', 'management', 'owner'], permissionSummary: 'admin, manager, management, owner', recommendedRole: 'admin' },

  // Owner & Finance Center
  { path: '/owner', label: 'Owner Executive Portal', category: 'Owner', requiredRoles: ['owner'], permissionSummary: 'owner only', recommendedRole: 'owner' },
  { path: '/owner/exchange', label: 'Owner Exchange Management', category: 'Owner', requiredRoles: ['owner'], permissionSummary: 'owner only', recommendedRole: 'owner' },
  { path: '/owner/orders', label: 'Owner Orders Workspace', category: 'Owner', requiredRoles: ['owner'], permissionSummary: 'owner only', recommendedRole: 'owner' },
  { path: '/owner/games', label: 'Owner Game Registry', category: 'Owner', requiredRoles: ['owner'], permissionSummary: 'owner only', recommendedRole: 'owner' },
  { path: '/owner/discord', label: 'Owner Discord Infrastructure', category: 'Owner', requiredRoles: ['owner'], permissionSummary: 'owner only', recommendedRole: 'owner' },
  { path: '/owner/users', label: 'Owner User & Role Governance', category: 'Owner', requiredRoles: ['owner'], permissionSummary: 'owner only', recommendedRole: 'owner' },
  { path: '/owner/website', label: 'Owner Financial & Site Config', category: 'Owner', requiredRoles: ['owner'], permissionSummary: 'owner only', recommendedRole: 'owner' },
  { path: '/owner/finance', label: 'Owner Finance Center Overview', category: 'Finance', requiredRoles: ['owner'], permissionSummary: 'owner only', recommendedRole: 'owner' },
  { path: '/owner/finance?section=accounts', label: 'Finance Accounts & Treasury', category: 'Finance', requiredRoles: ['owner'], permissionSummary: 'owner only', recommendedRole: 'owner' },
  { path: '/owner/finance?section=transactions', label: 'Finance Transactions & Transfers', category: 'Finance', requiredRoles: ['owner'], permissionSummary: 'owner only', recommendedRole: 'owner' },
  { path: '/owner/finance?section=payments', label: 'Finance Payments & Withdrawals', category: 'Finance', requiredRoles: ['owner'], permissionSummary: 'owner only', recommendedRole: 'owner' },
  { path: '/owner/finance?section=advanced', label: 'Advanced Accounting & Reports', category: 'Finance', requiredRoles: ['owner'], permissionSummary: 'owner only', recommendedRole: 'owner' },
  { path: '/owner/finance?section=advanced&view=reconciliation', label: 'Balance Reconciliation', category: 'Finance', requiredRoles: ['owner'], permissionSummary: 'owner only', recommendedRole: 'owner' },
  { path: '/owner/finance?section=advanced&view=integrity', label: 'Finance Integrity Checks', category: 'Finance', requiredRoles: ['owner'], permissionSummary: 'owner only', recommendedRole: 'owner' },
];

export function matchRouteMeta(pathWithQuery: string): DevRouteItem | null {
  const exact = DEV_ROUTE_CATALOG.find((r) => r.path === pathWithQuery);
  if (exact) return exact;
  const pathname = pathWithQuery.split('?')[0];
  const byPath = DEV_ROUTE_CATALOG.find((r) => r.path.split('?')[0] === pathname);
  if (byPath) return byPath;

  if (pathname.startsWith('/owner')) {
    return DEV_ROUTE_CATALOG.find((r) => r.path === '/owner')!;
  }
  if (pathname.startsWith('/admin')) {
    return DEV_ROUTE_CATALOG.find((r) => r.path === '/admin')!;
  }
  if (pathname.startsWith('/management/kyc') || pathname === '/KYCreview') {
    return DEV_ROUTE_CATALOG.find((r) => r.path === '/KYCreview')!;
  }
  if (pathname.startsWith('/management')) {
    return DEV_ROUTE_CATALOG.find((r) => r.path === '/management')!;
  }
  if (pathname.startsWith('/exchange/orders/')) {
    return DEV_ROUTE_CATALOG.find((r) => r.path.startsWith('/exchange/orders/'))!;
  }
  if (pathname.startsWith('/exchange/trades/')) {
    return DEV_ROUTE_CATALOG.find((r) => r.path.startsWith('/exchange/trades/'))!;
  }
  if (pathname.startsWith('/exchange/transactions/')) {
    return DEV_ROUTE_CATALOG.find((r) => r.path.startsWith('/exchange/transactions/'))!;
  }
  if (pathname.startsWith('/exchange')) {
    return DEV_ROUTE_CATALOG.find((r) => r.path === '/exchange')!;
  }
  return null;
}

export function canUserAccessRoute(user: User | null, pathWithQuery: string): boolean {
  const meta = matchRouteMeta(pathWithQuery);
  if (!meta) {
    return Boolean(user);
  }
  if (meta.requiredRoles === 'public') return true;
  if (!user) return false;
  if (meta.requiredRoles === 'authenticated') return true;
  const userRoles = (user.roles || []).map((r) => String(r).toLowerCase());
  return meta.requiredRoles.some((reqRole) => userRoles.includes(reqRole.toLowerCase()));
}

export function getDefaultDashboardForUser(user: User | null): string {
  if (!user) return '/';
  const roles = (user.roles || []).map((r) => String(r).toLowerCase());
  if (roles.includes('owner')) return '/owner';
  if (roles.includes('admin')) return '/admin';
  if (roles.includes('management') || roles.includes('manager')) return '/management';
  if (roles.includes('staff')) return '/staff';
  if (roles.includes('advertiser') && !roles.includes('booster')) return '/advertiser';
  if (roles.includes('exchanger') && !roles.includes('booster')) return '/exchange/dashboard';
  return '/dashboard';
}
