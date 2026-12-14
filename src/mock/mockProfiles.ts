import { User } from '../types/auth';

export type MockRoleKey =
  | 'owner'
  | 'admin'
  | 'management'
  | 'staff'
  | 'booster'
  | 'advertiser'
  | 'exchanger'
  | 'booster_advertiser'
  | 'booster_exchanger'
  | 'staff_booster'
  | 'member'
  | 'guest'
  | 'custom';

export interface AppRoleDefinition {
  role: string;
  label: string;
  summary: string;
}

/**
 * Authoritative application role keys discovered from src/App.tsx, Header.tsx,
 * DashboardSidebar.tsx, KycReviewPage.tsx, WalletPage.tsx, and Operations/Finance workspaces.
 */
export const ALL_APP_ROLE_OPTIONS: AppRoleDefinition[] = [
  { role: 'owner', label: 'Owner', summary: 'Owner Portal, Finance Center, Site Treasury, Exchange Management' },
  { role: 'admin', label: 'Admin', summary: 'Admin Hub, Users, Wallets, KYC Review, Operations' },
  { role: 'management', label: 'Management', summary: 'Management Portal, Orders, Applications' },
  { role: 'manager', label: 'Manager', summary: 'Order Management, KYC Review, Applications, Roster Assignment' },
  { role: 'staff', label: 'Staff', summary: 'Staff Operations, Proof Verification, Read-Only Orders' },
  { role: 'booster', label: 'Booster', summary: 'Booster Hub, Order Claims, Payout Withdrawals (Deposits Locked)' },
  { role: 'pilot', label: 'Pilot', summary: 'Piloted Runs Eligibility, Wallet & Withdrawals' },
  { role: 'advertiser', label: 'Advertiser', summary: 'Advertiser Portal, Order Creation, Wallet Deposits & Invoices' },
  { role: 'exchanger', label: 'Exchanger', summary: 'Exchange Overview & Trading Dashboard, Buy Orders, P2P Escrow' },
  { role: 'member', label: 'Member', summary: 'Base authenticated account without privileged portal access' },
];

const ROLE_PERMISSION_MAP: Record<string, string[]> = {
  owner: ['manage_treasury', 'manage_finance_center', 'manage_exchange_config', 'manage_feature_gates', 'view_audit_logs'],
  admin: ['manage_orders', 'manage_kyc', 'manage_users', 'review_deposits', 'review_withdrawals'],
  management: ['manage_orders', 'assign_boosters', 'view_management_overview'],
  manager: ['manage_orders', 'manage_kyc', 'assign_boosters'],
  staff: ['verify_proofs', 'view_orders'],
  booster: ['claim_orders', 'submit_proofs', 'request_withdrawals'],
  pilot: ['claim_pilot_orders', 'submit_proofs'],
  advertiser: ['create_orders', 'fund_wallet', 'track_advertiser_orders'],
  exchanger: ['manage_exchange_trades', 'create_buy_orders', 'set_exchange_rates'],
  member: [],
};

export function computePermissionsForRoles(roles: string[]): string[] {
  const perms = new Set<string>();
  for (const raw of roles) {
    const key = String(raw).toLowerCase();
    for (const p of ROLE_PERMISSION_MAP[key] || []) {
      perms.add(p);
    }
  }
  return Array.from(perms);
}

const STORAGE_MOCK_CUSTOM_ROLES_KEY = 'g4x_mock_custom_roles';

export function getCustomMockRoles(): string[] {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return ['booster', 'advertiser'];
  }
  try {
    const raw = localStorage.getItem(STORAGE_MOCK_CUSTOM_ROLES_KEY);
    if (!raw) return ['booster', 'advertiser'];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const allowed = new Set(ALL_APP_ROLE_OPTIONS.map((r) => r.role));
      const clean = parsed.map((r) => String(r).toLowerCase()).filter((r) => allowed.has(r));
      return clean.length > 0 ? clean : ['member'];
    }
  } catch {
    // ignore storage parse failure
  }
  return ['booster', 'advertiser'];
}

export function setCustomMockRoles(roles: string[]): string[] {
  const allowed = new Set(ALL_APP_ROLE_OPTIONS.map((r) => r.role));
  const clean = Array.from(
    new Set(roles.map((r) => String(r).toLowerCase()).filter((r) => allowed.has(r)))
  );
  const finalRoles = clean.length > 0 ? clean : ['member'];
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_MOCK_CUSTOM_ROLES_KEY, JSON.stringify(finalRoles));
  }
  return finalRoles;
}

export interface MockProfileInfo {
  key: MockRoleKey;
  label: string;
  badge: string;
  description: string;
  category: 'core' | 'operations' | 'multi' | 'unauth' | 'custom';
  user: User | null;
}

export const MOCK_PROFILES: Record<MockRoleKey, MockProfileInfo> = {
  owner: {
    key: 'owner',
    label: 'Owner (Executive & Operations)',
    badge: '👑 Owner',
    description: 'Full access including Owner Portal, Owner Finance Center, Site Treasury, Exchange Management, Admin & KYC.',
    category: 'operations',
    user: {
      id: 'usr-owner-001',
      discordId: '100000000000000001',
      username: 'g4x_owner_demo',
      displayName: 'G4X Owner (Demo)',
      avatar: '/assets/roles/booster-icon.webp',
      phoneNumber: '+1-555-0101',
      telegramUsername: '@g4x_owner_demo',
      whatsappNumber: '+1-555-0101',
      isActive: true,
      advertiserRank: 'Diamond VIP',
      kycStatus: 'verified',
      gameApprovals: ['wow_midnight', 'rainbow_six_siege', 'valorant'],
      roles: ['owner', 'admin', 'manager', 'management', 'staff', 'booster', 'pilot', 'advertiser', 'exchanger'],
      permissions: ['*'],
    },
  },
  admin: {
    key: 'admin',
    label: 'Admin (Operations & Users)',
    badge: '🛡️ Admin',
    description: 'Access to Admin Portal, Order Workspace, KYC Review, User/Wallet Controls, and Operations. Treasury remains locked.',
    category: 'operations',
    user: {
      id: 'usr-admin-002',
      discordId: '100000000000000002',
      username: 'alex_admin_demo',
      displayName: 'Alex (Admin)',
      avatar: null,
      phoneNumber: '+1-555-0102',
      telegramUsername: '@alex_admin_demo',
      whatsappNumber: '+1-555-0102',
      isActive: true,
      kycStatus: 'verified',
      gameApprovals: ['wow_midnight'],
      roles: ['admin', 'manager', 'staff'],
      permissions: ['manage_orders', 'manage_kyc', 'manage_users', 'review_deposits', 'review_withdrawals'],
    },
  },
  management: {
    key: 'management',
    label: 'Management (Operations Manager)',
    badge: '💼 Management',
    description: 'Access to Management Portal, Order Management, Applications, and KYC Review. No Admin Hub or Owner Treasury.',
    category: 'operations',
    user: {
      id: 'usr-mgmt-007',
      discordId: '100000000000000007',
      username: 'maya_manager_demo',
      displayName: 'Maya (Management)',
      avatar: null,
      phoneNumber: '+1-555-0107',
      telegramUsername: '@maya_manager_demo',
      whatsappNumber: null,
      isActive: true,
      kycStatus: 'verified',
      gameApprovals: ['wow_midnight'],
      roles: ['management', 'manager', 'staff'],
      permissions: ['manage_orders', 'manage_kyc', 'assign_boosters'],
    },
  },
  staff: {
    key: 'staff',
    label: 'Staff (Read-Only Orders & Proofs)',
    badge: '⚡ Staff',
    description: 'Access to Staff Portal, Proof Review, and read-only Order inspection. No KYC Review, Admin, or Owner access.',
    category: 'operations',
    user: {
      id: 'usr-staff-008',
      discordId: '100000000000000008',
      username: 'sam_staff_demo',
      displayName: 'Sam (Staff)',
      avatar: null,
      phoneNumber: null,
      telegramUsername: '@sam_staff_demo',
      whatsappNumber: null,
      isActive: true,
      kycStatus: 'verified',
      gameApprovals: [],
      roles: ['staff'],
      permissions: ['verify_proofs', 'view_orders'],
    },
  },
  booster: {
    key: 'booster',
    label: 'Booster / Pilot',
    badge: '⚔️ Booster',
    description: 'Booster dashboard, Wallet (deposits locked — automatic order credits only), Withdraw, Profile, and Booster Hub.',
    category: 'core',
    user: {
      id: 'usr-booster-003',
      discordId: '100000000000000003',
      username: 'valkyrie_booster_demo',
      displayName: 'Valkyrie (Booster)',
      avatar: '/assets/roles/booster-icon.webp',
      phoneNumber: '+1-555-0103',
      telegramUsername: '@valkyrie_demo',
      whatsappNumber: null,
      isActive: true,
      kycStatus: 'verified',
      gameApprovals: ['wow_midnight', 'rainbow_six_siege'],
      roles: ['booster', 'pilot'],
      permissions: ['claim_orders', 'submit_proofs', 'request_withdrawals'],
    },
  },
  advertiser: {
    key: 'advertiser',
    label: 'Advertiser',
    badge: '📢 Advertiser',
    description: 'Advertiser Portal, Order Creation, Wallet deposits/invoices, Withdraw, and Exchange Marketplace.',
    category: 'core',
    user: {
      id: 'usr-adv-004',
      discordId: '100000000000000004',
      username: 'admaster_demo',
      displayName: 'AdMaster (Advertiser)',
      avatar: '/assets/roles/advertiser-icon.webp',
      phoneNumber: '+1-555-0104',
      telegramUsername: '@admaster_demo',
      whatsappNumber: '+1-555-0104',
      isActive: true,
      advertiserRank: 'Diamond',
      kycStatus: 'verified',
      gameApprovals: [],
      roles: ['advertiser'],
      permissions: ['create_orders', 'fund_wallet', 'track_advertiser_orders'],
    },
  },
  exchanger: {
    key: 'exchanger',
    label: 'Exchanger',
    badge: '💱 Exchanger',
    description: 'Exchange Overview & Trading Dashboard, Wallet deposits/withdrawals, and Discord Commands.',
    category: 'core',
    user: {
      id: 'usr-exch-005',
      discordId: '100000000000000005',
      username: 'swift_exchanger_demo',
      displayName: 'Swift (Exchanger)',
      avatar: '/assets/roles/exchanger-icon.webp',
      phoneNumber: '+1-555-0105',
      telegramUsername: '@swift_exchanger_demo',
      whatsappNumber: null,
      isActive: true,
      kycStatus: 'verified',
      gameApprovals: [],
      roles: ['exchanger'],
      permissions: ['manage_exchange_trades', 'set_exchange_rates'],
    },
  },
  booster_advertiser: {
    key: 'booster_advertiser',
    label: 'Booster + Advertiser (Multi-Role)',
    badge: '⚔️📢 Booster+Adv',
    description: 'Multi-role user with both Booster and Advertiser portals, deposits unlocked via Advertiser role.',
    category: 'multi',
    user: {
      id: 'usr-hybrid-009',
      discordId: '100000000000000009',
      username: 'hybrid_partner_demo',
      displayName: 'Kael (Booster + Adv)',
      avatar: null,
      phoneNumber: '+1-555-0109',
      telegramUsername: '@kael_hybrid_demo',
      whatsappNumber: null,
      isActive: true,
      advertiserRank: 'Gold',
      kycStatus: 'verified',
      gameApprovals: ['wow_midnight'],
      roles: ['booster', 'pilot', 'advertiser'],
      permissions: ['claim_orders', 'submit_proofs', 'create_orders', 'fund_wallet', 'request_withdrawals'],
    },
  },
  booster_exchanger: {
    key: 'booster_exchanger',
    label: 'Booster + Exchanger (Multi-Role)',
    badge: '⚔️💱 Booster+Exch',
    description: 'Multi-role user combining Booster runs with P2P Exchange trading.',
    category: 'multi',
    user: {
      id: 'usr-hybrid-010',
      discordId: '100000000000000010',
      username: 'nexus_trader_demo',
      displayName: 'Nexus (Booster + Exch)',
      avatar: null,
      phoneNumber: '+1-555-0110',
      telegramUsername: '@nexus_demo',
      whatsappNumber: null,
      isActive: true,
      kycStatus: 'verified',
      gameApprovals: ['wow_midnight'],
      roles: ['booster', 'exchanger'],
      permissions: ['claim_orders', 'submit_proofs', 'manage_exchange_trades', 'request_withdrawals'],
    },
  },
  staff_booster: {
    key: 'staff_booster',
    label: 'Staff + Booster (Multi-Role)',
    badge: '⚡⚔️ Staff+Booster',
    description: 'Staff member who also boosts orders; has Staff Portal + Booster Hub, but no Management/Admin/KYC.',
    category: 'multi',
    user: {
      id: 'usr-hybrid-011',
      discordId: '100000000000000011',
      username: 'guardian_staff_demo',
      displayName: 'Guardian (Staff + Booster)',
      avatar: null,
      phoneNumber: null,
      telegramUsername: '@guardian_demo',
      whatsappNumber: null,
      isActive: true,
      kycStatus: 'verified',
      gameApprovals: ['wow_midnight'],
      roles: ['staff', 'booster'],
      permissions: ['verify_proofs', 'view_orders', 'claim_orders', 'submit_proofs'],
    },
  },
  member: {
    key: 'member',
    label: 'Regular User (Authenticated Member)',
    badge: '👤 Member',
    description: 'Authenticated regular user without Wallet, Booster, Advertiser, Staff, Admin, or Owner roles (tests access-denied guards).',
    category: 'core',
    user: {
      id: 'usr-member-006',
      discordId: '100000000000000006',
      username: 'sina_member_demo',
      displayName: 'Sina (Member)',
      avatar: null,
      phoneNumber: null,
      telegramUsername: '@sina_member_demo',
      whatsappNumber: null,
      isActive: true,
      kycStatus: 'none',
      gameApprovals: [],
      roles: ['member'],
      permissions: [],
    },
  },
  custom: {
    key: 'custom',
    label: 'Custom Role Combination',
    badge: '🧩 Custom',
    description: 'Compose any arbitrary combination of project roles to test permission boundaries.',
    category: 'custom',
    user: {
      id: 'usr-custom-999',
      discordId: '100000000000000999',
      username: 'custom_dev_demo',
      displayName: 'Custom Lab User',
      avatar: null,
      phoneNumber: '+1-555-0199',
      telegramUsername: '@custom_dev_demo',
      whatsappNumber: null,
      isActive: true,
      kycStatus: 'verified',
      gameApprovals: ['wow_midnight'],
      roles: ['booster', 'advertiser'],
      permissions: ['claim_orders', 'submit_proofs', 'create_orders', 'fund_wallet'],
    },
  },
  guest: {
    key: 'guest',
    label: 'Guest (Unauthenticated)',
    badge: '🔒 Guest',
    description: 'Unauthenticated visitor (user = null). Tests public pages and /dev/login redirect guard.',
    category: 'unauth',
    user: null,
  },
};

export function getMockUser(roleKey: MockRoleKey): User | null {
  if (roleKey === 'custom') {
    const roles = getCustomMockRoles();
    return {
      ...MOCK_PROFILES.custom.user!,
      roles,
      permissions: computePermissionsForRoles(roles),
      advertiserRank: roles.includes('advertiser') ? 'Silver' : null,
      gameApprovals: roles.includes('booster') || roles.includes('pilot') ? ['wow_midnight'] : [],
    };
  }
  const profile = MOCK_PROFILES[roleKey];
  if (!profile) {
    return null;
  }
  return profile.user;
}
