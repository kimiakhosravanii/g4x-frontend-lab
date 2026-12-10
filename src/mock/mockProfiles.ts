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
  | 'guest';

export interface MockProfileInfo {
  key: MockRoleKey;
  label: string;
  badge: string;
  description: string;
  category: 'core' | 'operations' | 'multi' | 'unauth';
  user: User | null;
}

export const MOCK_PROFILES: Record<MockRoleKey, MockProfileInfo> = {
  owner: {
    key: 'owner',
    label: 'Owner (Full Executive Access)',
    badge: '👑 Owner',
    description: 'Full access including Owner Portal, Owner Finance Center, Treasury, Exchange Management, Admin & KYC.',
    category: 'operations',
    user: {
      discordId: '100000000000000001',
      username: 'g4x_owner_demo',
      displayName: 'G4X Owner (Demo)',
      phoneNumber: '+1-555-0101',
      telegramUsername: '@g4x_owner_demo',
      whatsappNumber: '+1-555-0101',
      isActive: true,
      advertiserRank: 'Diamond VIP',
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
      discordId: '100000000000000002',
      username: 'alex_admin_demo',
      displayName: 'Alex (Admin)',
      phoneNumber: '+1-555-0102',
      telegramUsername: '@alex_admin_demo',
      whatsappNumber: '+1-555-0102',
      isActive: true,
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
      discordId: '100000000000000007',
      username: 'maya_manager_demo',
      displayName: 'Maya (Management)',
      phoneNumber: '+1-555-0107',
      telegramUsername: '@maya_manager_demo',
      whatsappNumber: null,
      isActive: true,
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
      discordId: '100000000000000008',
      username: 'sam_staff_demo',
      displayName: 'Sam (Staff)',
      phoneNumber: null,
      telegramUsername: '@sam_staff_demo',
      whatsappNumber: null,
      isActive: true,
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
      discordId: '100000000000000003',
      username: 'valkyrie_booster_demo',
      displayName: 'Valkyrie (Booster)',
      phoneNumber: '+1-555-0103',
      telegramUsername: '@valkyrie_demo',
      whatsappNumber: null,
      isActive: true,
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
      discordId: '100000000000000004',
      username: 'admaster_demo',
      displayName: 'AdMaster (Advertiser)',
      phoneNumber: '+1-555-0104',
      telegramUsername: '@admaster_demo',
      whatsappNumber: '+1-555-0104',
      isActive: true,
      advertiserRank: 'Diamond',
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
      discordId: '100000000000000005',
      username: 'swift_exchanger_demo',
      displayName: 'Swift (Exchanger)',
      phoneNumber: '+1-555-0105',
      telegramUsername: '@swift_exchanger_demo',
      whatsappNumber: null,
      isActive: true,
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
      discordId: '100000000000000009',
      username: 'hybrid_partner_demo',
      displayName: 'Kael (Booster + Adv)',
      phoneNumber: '+1-555-0109',
      telegramUsername: '@kael_hybrid_demo',
      whatsappNumber: null,
      isActive: true,
      advertiserRank: 'Gold',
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
      discordId: '100000000000000010',
      username: 'nexus_trader_demo',
      displayName: 'Nexus (Booster + Exch)',
      phoneNumber: '+1-555-0110',
      telegramUsername: '@nexus_demo',
      whatsappNumber: null,
      isActive: true,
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
      discordId: '100000000000000011',
      username: 'guardian_staff_demo',
      displayName: 'Guardian (Staff + Booster)',
      phoneNumber: null,
      telegramUsername: '@guardian_demo',
      whatsappNumber: null,
      isActive: true,
      roles: ['staff', 'booster'],
      permissions: ['verify_proofs', 'view_orders', 'claim_orders', 'submit_proofs'],
    },
  },
  member: {
    key: 'member',
    label: 'Regular Member (No Portal Roles)',
    badge: '👤 Member',
    description: 'Authenticated member without Wallet, Booster, Advertiser, Staff, Admin, or Owner roles (tests access-denied guards).',
    category: 'core',
    user: {
      discordId: '100000000000000006',
      username: 'sina_member_demo',
      displayName: 'Sina (Member)',
      phoneNumber: null,
      telegramUsername: '@sina_member_demo',
      whatsappNumber: null,
      isActive: true,
      roles: ['member'],
      permissions: [],
    },
  },
  guest: {
    key: 'guest',
    label: 'Guest (Unauthenticated)',
    badge: '🔒 Guest',
    description: 'Unauthenticated visitor (user = null). Tests public pages and DashboardLayout login gate.',
    category: 'unauth',
    user: null,
  },
};

export function getMockUser(roleKey: MockRoleKey): User | null {
  const profile = MOCK_PROFILES[roleKey];
  if (!profile) {
    return null;
  }
  return profile.user;
}
