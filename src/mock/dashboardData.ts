/**
 * dashboardData.ts — Authoritative Structured Mock Data for G4X Member Dashboard
 * Conforms to G4X Gaming Services Design System & Technical Specifications
 */

export interface DashboardUser {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  role: string;
  roleBadge: string;
  vendorTier: string;
  email: string;
  discordTag: string;
  memberSince: string;
}

export interface KpiCardData {
  id: string;
  title: string;
  amount: string;
  amountCents: number;
  statusText?: string;
  description: string;
  trendText?: string;
  trendPositive?: boolean | null;
  accentColor: string;
  iconName: 'wallet' | 'gamepad' | 'clock' | 'trending-up';
}

export interface ChartDataPoint {
  date: string;
  label: string;
  amount: number;
  amountFormatted: string;
  ordersCount: number;
}

export interface ChartRangeDataset {
  periodLabel: string;
  totalEarnings: string;
  growthPercentage: string;
  growthPositive: boolean;
  points: ChartDataPoint[];
}

export interface ActiveOrder {
  id: number;
  orderRef: string;
  game: string;
  gameSlug: 'wow' | 'diablo4' | 'poe2' | 'tarkov';
  serviceTitle: string;
  status: 'In Progress' | 'Assigned' | 'Pending Review' | 'Completed';
  statusColor: string;
  remainingTime: string;
  earnings: string;
  earningsCents: number;
  role: string;
  discordChannel: string;
  discordUrl: string;
  customerName: string;
  notes: string;
  progressPercentage: number;
  createdAt: string;
}

export interface RecentActivityItem {
  id: number;
  type: 'order_completed' | 'withdrawal_pending' | 'order_payment' | 'kyc_verified' | 'system_alert';
  title: string;
  description: string;
  timestamp: string;
  amount: string | null;
  status: 'success' | 'warning' | 'info' | 'error';
  statusColor: string;
}

export interface DashboardNotification {
  id: number;
  title: string;
  message: string;
  timeAgo: string;
  read: boolean;
  type: 'order' | 'finance' | 'system';
}

// ─── User Profile ────────────────────────────────────────────────────────────
export const mockDashboardUser: DashboardUser = {
  id: 'usr_g4x_8801',
  username: 'G4X_Boss',
  displayName: 'Boss',
  avatarUrl: '',
  role: 'PRO VENDOR',
  roleBadge: 'OWNER / PRO BOOSTER',
  vendorTier: 'Tier 3 Grandmaster',
  email: 'boss@g4x.gg',
  discordTag: 'G4X_Boss#0001',
  memberSince: 'March 2025',
};

// ─── KPI Cards ───────────────────────────────────────────────────────────────
export const mockKpiCards: KpiCardData[] = [
  {
    id: 'kpi_available_balance',
    title: 'Available Balance',
    amount: '$1,250.00',
    amountCents: 125000,
    statusText: 'Available',
    description: 'Ready for withdrawal',
    trendText: '+18.2% vs last week',
    trendPositive: true,
    accentColor: '#D6A600', // Gold
    iconName: 'wallet',
  },
  {
    id: 'kpi_active_orders',
    title: 'Active Orders',
    amount: '2',
    amountCents: 2,
    description: 'Currently running',
    trendText: '3 runs scheduled today',
    trendPositive: true,
    accentColor: '#36C98F', // Success Green
    iconName: 'gamepad',
  },
  {
    id: 'kpi_pending_withdrawals',
    title: 'Pending Withdrawals',
    amount: '$250.00',
    amountCents: 25000,
    description: 'Processing',
    trendText: 'Estimated in 24h',
    trendPositive: null,
    accentColor: '#F5B942', // Warning Orange
    iconName: 'clock',
  },
  {
    id: 'kpi_total_earnings',
    title: 'Total Earnings',
    amount: '$4,850.00',
    amountCents: 485000,
    description: 'Lifetime earnings',
    trendText: '+12.4% this month',
    trendPositive: true,
    accentColor: '#A78BFA', // Purple
    iconName: 'trending-up',
  },
];

// ─── Chart Datasets (30D, 90D, All) ──────────────────────────────────────────
export const mockChartDatasets: Record<'30D' | '90D' | 'All', ChartRangeDataset> = {
  '30D': {
    periodLabel: 'Last 30 Days',
    totalEarnings: '$1,250.00',
    growthPercentage: '+31.5%',
    growthPositive: true,
    points: [
      { date: '2026-10-27', label: 'Oct 27', amount: 85, amountFormatted: '$85.00', ordersCount: 1 },
      { date: '2026-10-31', label: 'Oct 31', amount: 150, amountFormatted: '$150.00', ordersCount: 2 },
      { date: '2026-11-04', label: 'Nov 04', amount: 120, amountFormatted: '$120.00', ordersCount: 2 },
      { date: '2026-11-08', label: 'Nov 08', amount: 260, amountFormatted: '$260.00', ordersCount: 4 },
      { date: '2026-11-12', label: 'Nov 12', amount: 195, amountFormatted: '$195.00', ordersCount: 3 },
      { date: '2026-11-16', label: 'Nov 16', amount: 340, amountFormatted: '$340.00', ordersCount: 5 },
      { date: '2026-11-20', label: 'Nov 20', amount: 280, amountFormatted: '$280.00', ordersCount: 4 },
      { date: '2026-11-24', label: 'Nov 24', amount: 410, amountFormatted: '$410.00', ordersCount: 6 },
      { date: '2026-11-26', label: 'Today', amount: 520, amountFormatted: '$520.00', ordersCount: 7 },
    ],
  },
  '90D': {
    periodLabel: 'Last 90 Days',
    totalEarnings: '$3,820.00',
    growthPercentage: '+24.1%',
    growthPositive: true,
    points: [
      { date: '2026-09-01', label: 'Sep 01', amount: 220, amountFormatted: '$220.00', ordersCount: 4 },
      { date: '2026-09-15', label: 'Sep 15', amount: 480, amountFormatted: '$480.00', ordersCount: 7 },
      { date: '2026-10-01', label: 'Oct 01', amount: 620, amountFormatted: '$620.00', ordersCount: 9 },
      { date: '2026-10-15', label: 'Oct 15', amount: 890, amountFormatted: '$890.00', ordersCount: 13 },
      { date: '2026-11-01', label: 'Nov 01', amount: 1150, amountFormatted: '$1,150.00', ordersCount: 16 },
      { date: '2026-11-15', label: 'Nov 15', amount: 2450, amountFormatted: '$2,450.00', ordersCount: 32 },
      { date: '2026-11-26', label: 'Current', amount: 3820, amountFormatted: '$3,820.00', ordersCount: 48 },
    ],
  },
  'All': {
    periodLabel: 'All-Time Revenue',
    totalEarnings: '$4,850.00',
    growthPercentage: '+48.6%',
    growthPositive: true,
    points: [
      { date: '2026-03-01', label: 'Mar 26', amount: 350, amountFormatted: '$350.00', ordersCount: 5 },
      { date: '2026-05-01', label: 'May 26', amount: 980, amountFormatted: '$980.00', ordersCount: 14 },
      { date: '2026-07-01', label: 'Jul 26', amount: 1850, amountFormatted: '$1,850.00', ordersCount: 26 },
      { date: '2026-09-01', label: 'Sep 26', amount: 3100, amountFormatted: '$3,100.00', ordersCount: 44 },
      { date: '2026-11-26', label: 'Nov 26', amount: 4850, amountFormatted: '$4,850.00', ordersCount: 68 },
    ],
  },
};

// ─── Active Orders & Runs ────────────────────────────────────────────────────
export const mockActiveOrders: ActiveOrder[] = [
  {
    id: 1041,
    orderRef: 'G4X-1041',
    game: 'World of Warcraft',
    gameSlug: 'wow',
    serviceTitle: 'Mythic+ Time Run',
    status: 'In Progress',
    statusColor: '#36C98F', // Success Green
    remainingTime: '2h left',
    earnings: '$45.00',
    earningsCents: 4500,
    role: 'Tank Lead',
    discordChannel: '#wow-mythic-1041',
    discordUrl: 'https://discord.com',
    customerName: 'ShadowRogue99',
    notes: 'Keys: +12 Grim Batol in-time guarantee. Keep team synced in Discord voice channel.',
    progressPercentage: 65,
    createdAt: '2026-11-25T21:30:00Z',
  },
  {
    id: 1042,
    orderRef: 'G4X-1042',
    game: 'Diablo IV',
    gameSlug: 'diablo4',
    serviceTitle: 'Speed Runs · Loot',
    status: 'Assigned',
    statusColor: '#38BDF8', // Info Blue
    remainingTime: '5h left',
    earnings: '$60.00',
    earningsCents: 6000,
    role: 'Carry Booster',
    discordChannel: '#d4-pit-runs-1042',
    discordUrl: 'https://discord.com',
    customerName: 'VortexBarb',
    notes: '5x Pit Tier 100 speed runs with priority boss loot drop allocation.',
    progressPercentage: 20,
    createdAt: '2026-11-25T19:00:00Z',
  },
];

// ─── Recent Activity ─────────────────────────────────────────────────────────
export const mockRecentActivities: RecentActivityItem[] = [
  {
    id: 1,
    type: 'order_completed',
    title: 'Order Completed',
    description: 'World of Warcraft — G4X-1039',
    timestamp: 'Today, 18:45',
    amount: '+$85.00',
    status: 'success',
    statusColor: '#36C98F',
  },
  {
    id: 2,
    type: 'withdrawal_pending',
    title: 'Withdrawal Pending',
    description: 'Request #WD-4572 (Tether USDT)',
    timestamp: 'Today, 14:10',
    amount: '-$250.00',
    status: 'warning',
    statusColor: '#F5B942',
  },
  {
    id: 3,
    type: 'order_payment',
    title: 'Order Payment',
    description: 'Diablo IV — G4X-1038',
    timestamp: 'Yesterday, 22:30',
    amount: '+$60.00',
    status: 'success',
    statusColor: '#36C98F',
  },
  {
    id: 4,
    type: 'kyc_verified',
    title: 'Identity Verified',
    description: 'Level 2 Professional Vendor Verification Approved',
    timestamp: 'Nov 22, 2026',
    amount: null,
    status: 'info',
    statusColor: '#38BDF8',
  },
];

// ─── Notifications ───────────────────────────────────────────────────────────
export const mockNotifications: DashboardNotification[] = [
  {
    id: 1,
    title: 'New Boost Assigned',
    message: 'You have been assigned to Mythic+ Time Run (ORD-G4X-1041).',
    timeAgo: '15m ago',
    read: false,
    type: 'order',
  },
  {
    id: 2,
    title: 'Payout Reserved',
    message: 'Withdrawal of $250.00 is currently in settlement queue.',
    timeAgo: '2h ago',
    read: false,
    type: 'finance',
  },
  {
    id: 3,
    title: 'Vendor Tier Upgrade',
    message: 'Congratulations! You unlocked Diamond VIP Vendor perks.',
    timeAgo: '1d ago',
    read: true,
    type: 'system',
  },
];
