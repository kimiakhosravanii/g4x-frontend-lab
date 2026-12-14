import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getFrontendEnvConfig, isDevToolbarEnabled, isProdCompileTime } from '../../config/env';
import { useAuth } from '../../hooks/useAuth';
import {
  getActiveMockRole,
  setActiveMockRole,
  getActiveMockScenario,
  setActiveMockScenario,
  isMockModeActive,
  setMockModeActive,
  resetMockState,
  quickOwnerLogin,
  logoutMockSession,
  clearMockSessionStorage,
  setCustomMockSession,
  MockScenarioKey,
  EVENT_MOCK_ROLE_CHANGED,
  EVENT_MOCK_STATUS_CHANGED,
  EVENT_MOCK_SCENARIO_CHANGED,
} from '../../mock/mockManager';
import {
  ALL_APP_ROLE_OPTIONS,
  MOCK_PROFILES,
  MockRoleKey,
  getCustomMockRoles,
} from '../../mock/mockProfiles';
import {
  DEV_ROUTE_CATALOG,
  DevRouteCategory,
  DevRouteItem,
  canUserAccessRoute,
  getDefaultDashboardForUser,
} from '../../mock/devRouteCatalog';

const SCENARIOS: Array<{ key: MockScenarioKey; label: string; color: string }> = [
  { key: 'default', label: 'Default (Populated)', color: '#36C98F' },
  { key: 'empty', label: 'Empty Data', color: '#38BDF8' },
  { key: 'loading', label: 'Loading (2.2s)', color: '#F5B942' },
  { key: 'error', label: 'API Error (500)', color: '#F87171' },
  { key: 'forbidden', label: 'Forbidden (403)', color: '#A78BFA' },
  { key: 'unauthenticated', label: 'Unauthenticated (401)', color: '#FB7185' },
  { key: 'kyc_pending', label: 'KYC: Pending', color: '#FBBF24' },
  { key: 'kyc_approved', label: 'KYC: Approved', color: '#34D399' },
  { key: 'kyc_rejected', label: 'KYC: Rejected', color: '#F87171' },
  { key: 'wallet_zero', label: 'Wallet: $0.00', color: '#94A3B8' },
  { key: 'wallet_populated', label: 'Wallet: $4,850', color: '#A3E635' },
];

type ToolbarCorner = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
type ToolbarTab = 'roles' | 'routes' | 'scenarios';

const STORAGE_TOOLBAR_HIDDEN_KEY = 'g4x_dev_toolbar_hidden';
const STORAGE_TOOLBAR_CORNER_KEY = 'g4x_dev_toolbar_corner';

const ROUTE_CATEGORIES: Array<'All' | DevRouteCategory> = [
  'All',
  'Public',
  'Dashboard',
  'Orders',
  'Wallet',
  'Withdraw',
  'Profile',
  'Settings',
  'Advertiser',
  'Exchange',
  'Staff',
  'Management',
  'KYC',
  'Admin',
  'Owner',
  'Finance',
];

function getCornerStyle(corner: ToolbarCorner): React.CSSProperties {
  switch (corner) {
    case 'bottom-left':
      return { bottom: '16px', left: '16px' };
    case 'top-right':
      return { top: '16px', right: '16px' };
    case 'top-left':
      return { top: '16px', left: '16px' };
    case 'bottom-right':
    default:
      return { bottom: '16px', right: '16px' };
  }
}

export const DevToolbar: React.FC = () => {
  const toolbarAllowed = !isProdCompileTime() && isDevToolbarEnabled();
  const envConfig = getFrontendEnvConfig();
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isExpanded, setIsExpanded] = useState(false);
  const [isHidden, setIsHidden] = useState<boolean>(() => {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(STORAGE_TOOLBAR_HIDDEN_KEY) === 'true';
  });
  const [corner, setCorner] = useState<ToolbarCorner>(() => {
    if (typeof localStorage === 'undefined') return 'bottom-right';
    const raw = localStorage.getItem(STORAGE_TOOLBAR_CORNER_KEY) as ToolbarCorner | null;
    return raw && ['bottom-right', 'bottom-left', 'top-right', 'top-left'].includes(raw)
      ? raw
      : 'bottom-right';
  });
  const [activeTab, setActiveTab] = useState<ToolbarTab>('roles');
  const [activeRole, setActiveRoleState] = useState<MockRoleKey>(getActiveMockRole());
  const [activeScenario, setActiveScenarioState] = useState<MockScenarioKey>(getActiveMockScenario());
  const [mockActive, setMockActiveState] = useState<boolean>(isMockModeActive());
  const [customRoles, setCustomRoles] = useState<string[]>(() => getCustomMockRoles());

  // Route Navigator state
  const [routeSearch, setRouteSearch] = useState('');
  const [routeCategory, setRouteCategory] = useState<'All' | DevRouteCategory>('All');
  const [pendingRestrictedRoute, setPendingRestrictedRoute] = useState<DevRouteItem | null>(null);

  useEffect(() => {
    if (!toolbarAllowed) return;
    const handleRoleChange = (e: any) => {
      setActiveRoleState(e.detail?.role || getActiveMockRole());
    };
    const handleStatusChange = (e: any) => {
      setMockActiveState(e.detail?.active ?? isMockModeActive());
    };
    const handleScenarioChange = (e: any) => {
      setActiveScenarioState(e.detail?.scenario || getActiveMockScenario());
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'd') {
        setIsHidden((prev) => {
          const next = !prev;
          localStorage.setItem(STORAGE_TOOLBAR_HIDDEN_KEY, next ? 'true' : 'false');
          return next;
        });
      }
    };

    window.addEventListener(EVENT_MOCK_ROLE_CHANGED, handleRoleChange);
    window.addEventListener(EVENT_MOCK_STATUS_CHANGED, handleStatusChange);
    window.addEventListener(EVENT_MOCK_SCENARIO_CHANGED, handleScenarioChange);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener(EVENT_MOCK_ROLE_CHANGED, handleRoleChange);
      window.removeEventListener(EVENT_MOCK_STATUS_CHANGED, handleStatusChange);
      window.removeEventListener(EVENT_MOCK_SCENARIO_CHANGED, handleScenarioChange);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [toolbarAllowed]);

  const filteredRoutes = useMemo(() => {
    const q = routeSearch.trim().toLowerCase();
    return DEV_ROUTE_CATALOG.filter((item) => {
      if (routeCategory !== 'All' && item.category !== routeCategory) return false;
      if (!q) return true;
      return (
        item.path.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.permissionSummary.toLowerCase().includes(q)
      );
    });
  }, [routeSearch, routeCategory]);

  if (!toolbarAllowed) {
    return null;
  }

  const currentProfile = MOCK_PROFILES[activeRole] || MOCK_PROFILES.guest;

  const setHiddenPersist = (hidden: boolean) => {
    setIsHidden(hidden);
    if (hidden) setIsExpanded(false);
    localStorage.setItem(STORAGE_TOOLBAR_HIDDEN_KEY, hidden ? 'true' : 'false');
  };

  const cycleCorner = () => {
    const order: ToolbarCorner[] = ['bottom-right', 'bottom-left', 'top-left', 'top-right'];
    const next = order[(order.indexOf(corner) + 1) % order.length];
    setCorner(next);
    localStorage.setItem(STORAGE_TOOLBAR_CORNER_KEY, next);
  };

  const handleToggleMock = () => {
    if (envConfig.appMode !== 'mock') return;
    const next = !mockActive;
    setMockModeActive(next);
    window.location.reload();
  };

  const handleRouteSelect = (routeItem: DevRouteItem) => {
    if (canUserAccessRoute(user, routeItem.path)) {
      setPendingRestrictedRoute(null);
      navigate(routeItem.path);
      return;
    }
    setPendingRestrictedRoute(routeItem);
  };

  const handleSwitchAndNavigate = async (routeItem: DevRouteItem) => {
    setActiveMockScenario('default');
    setActiveMockRole(routeItem.recommendedRole);
    setPendingRestrictedRoute(null);
    await refreshUser();
    navigate(routeItem.path);
  };

  const handleToggleCustomRole = (role: string) => {
    setCustomRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  if (isHidden) {
    return (
      <button
        type="button"
        data-testid="dev-toolbar-reopen"
        onClick={() => setHiddenPersist(false)}
        title="Show G4X DevToolbar (Alt+Shift+D)"
        style={{
          position: 'fixed',
          ...getCornerStyle(corner),
          zIndex: 99999,
          width: '36px',
          height: '36px',
          borderRadius: '999px',
          backgroundColor: 'rgba(19, 16, 28, 0.9)',
          border: '1px solid rgba(214, 166, 0, 0.55)',
          color: '#FACC15',
          cursor: 'pointer',
          fontSize: '15px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.55)',
        }}
      >
        🛠️
      </button>
    );
  }

  return (
    <div
      data-testid="dev-toolbar"
      style={{
        position: 'fixed',
        ...getCornerStyle(corner),
        zIndex: 99999,
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '12.5px',
      }}
    >
      {!isExpanded ? (
        <button
          type="button"
          data-testid="dev-toolbar-toggle"
          onClick={() => setIsExpanded(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: '#181524',
            color: '#fff',
            border: '1px solid rgba(214, 166, 0, 0.5)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.55), 0 0 14px rgba(124, 58, 237, 0.35)',
            padding: '8px 14px',
            borderRadius: '999px',
            cursor: 'pointer',
            fontWeight: 600,
          }}
          title="Open G4X Frontend Lab DevToolbar (Alt+Shift+D to hide/show)"
        >
          <span>🛠️</span>
          <span>Lab ({envConfig.appMode.toUpperCase()})</span>
          <span
            style={{
              backgroundColor: 'rgba(124, 58, 237, 0.32)',
              color: '#e9d5ff',
              padding: '2px 8px',
              borderRadius: '12px',
              fontSize: '11.5px',
            }}
          >
            {currentProfile.badge}
          </span>
          {activeScenario !== 'default' && (
            <span
              style={{
                backgroundColor: 'rgba(245, 185, 66, 0.2)',
                color: '#F5B942',
                padding: '2px 7px',
                borderRadius: '12px',
                fontSize: '11px',
              }}
            >
              {activeScenario}
            </span>
          )}
        </button>
      ) : (
        <div
          style={{
            width: '450px',
            maxWidth: '94vw',
            maxHeight: '86vh',
            overflowY: 'auto',
            backgroundColor: '#13101c',
            border: '1px solid rgba(124, 58, 237, 0.45)',
            borderRadius: '16px',
            boxShadow: '0 16px 44px rgba(0,0,0,0.8)',
            color: '#e2e8f0',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              paddingBottom: '8px',
              gap: '8px',
            }}
          >
            <div>
              <h4 style={{ margin: 0, fontSize: '13.5px', fontWeight: 700, color: '#fff' }}>
                🛠️ G4X Frontend Lab Toolbar
              </h4>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                Mode: <strong style={{ color: '#D6A600' }}>{envConfig.appMode}</strong> · Dev-only
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <button
                type="button"
                onClick={cycleCorner}
                title={`Move corner (current: ${corner})`}
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: '#cbd5e1',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '11px',
                  padding: '3px 7px',
                }}
              >
                ⌖ Move
              </button>
              <button
                type="button"
                onClick={() => setHiddenPersist(true)}
                title="Hide toolbar (Alt+Shift+D to reopen)"
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: '#cbd5e1',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '11px',
                  padding: '3px 7px',
                }}
              >
                Hide
              </button>
              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  fontSize: '16px',
                  padding: '2px 5px',
                }}
                aria-label="Close DevToolbar"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Quick Session Action Strip */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
            <button
              type="button"
              onClick={async () => {
                quickOwnerLogin();
                await refreshUser();
              }}
              style={{
                background: 'rgba(250, 204, 21, 0.16)',
                border: '1px solid rgba(250, 204, 21, 0.45)',
                color: '#FACC15',
                fontSize: '11px',
                fontWeight: 700,
                padding: '4px 8px',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              ⚡ Quick Owner
            </button>
            <button
              type="button"
              onClick={() => {
                setIsExpanded(false);
                navigate('/dev/login');
              }}
              style={{
                background: 'rgba(139, 92, 246, 0.2)',
                border: '1px solid rgba(139, 92, 246, 0.45)',
                color: '#ddd6fe',
                fontSize: '11px',
                fontWeight: 600,
                padding: '4px 8px',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              🔑 /dev/login
            </button>
            <button
              type="button"
              onClick={() => navigate(getDefaultDashboardForUser(user))}
              style={{
                background: 'rgba(54, 201, 143, 0.15)',
                border: '1px solid rgba(54, 201, 143, 0.35)',
                color: '#34d399',
                fontSize: '11px',
                fontWeight: 600,
                padding: '4px 8px',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              📊 Dashboard
            </button>
            <button
              type="button"
              onClick={async () => {
                logoutMockSession();
                await refreshUser();
              }}
              style={{
                background: 'rgba(248, 113, 113, 0.14)',
                border: '1px solid rgba(248, 113, 113, 0.35)',
                color: '#fca5a5',
                fontSize: '11px',
                fontWeight: 600,
                padding: '4px 8px',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              Logout
            </button>
          </div>

          {/* Active Profile Banner */}
          <div
            style={{
              backgroundColor: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: '10px',
              padding: '8px 10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                {user ? `${user.displayName || user.username}` : 'Unauthenticated Guest'}
              </span>
              <span style={{ fontWeight: 700, color: '#D6A600', fontSize: '11.5px' }}>{currentProfile.badge}</span>
            </div>
            <div style={{ fontSize: '10.5px', color: '#94a3b8', lineHeight: 1.35 }}>
              Roles: <strong style={{ color: '#e2e8f0' }}>{user?.roles?.join(', ') || 'none'}</strong>
            </div>
          </div>

          {/* Section Tabs */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '4px', backgroundColor: 'rgba(255,255,255,0.03)', padding: '3px', borderRadius: '8px' }}>
            {([
              { id: 'roles', label: 'Roles & Custom' },
              { id: 'routes', label: `Pages (${DEV_ROUTE_CATALOG.length})` },
              { id: 'scenarios', label: 'Scenarios' },
            ] as const).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                style={{
                  padding: '5px 6px',
                  borderRadius: '6px',
                  fontSize: '11px',
                  fontWeight: 700,
                  border: 'none',
                  cursor: 'pointer',
                  backgroundColor: activeTab === t.id ? 'rgba(124, 58, 237, 0.45)' : 'transparent',
                  color: activeTab === t.id ? '#fff' : '#94a3b8',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB 1: ROLES */}
          {activeTab === 'roles' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                {(Object.keys(MOCK_PROFILES) as MockRoleKey[])
                  .filter((k) => k !== 'custom')
                  .map((roleKey) => {
                    const profile = MOCK_PROFILES[roleKey];
                    const isSelected = roleKey === activeRole;
                    return (
                      <button
                        key={roleKey}
                        type="button"
                        onClick={() => setActiveMockRole(roleKey)}
                        style={{
                          textAlign: 'left',
                          padding: '6px 9px',
                          borderRadius: '8px',
                          fontSize: '11px',
                          fontWeight: isSelected ? 700 : 500,
                          backgroundColor: isSelected ? 'rgba(124, 58, 237, 0.38)' : 'rgba(255,255,255,0.04)',
                          color: isSelected ? '#fff' : '#94a3b8',
                          border: isSelected ? '1px solid #8b5cf6' : '1px solid rgba(255,255,255,0.06)',
                          cursor: 'pointer',
                        }}
                      >
                        {profile.badge}
                      </button>
                    );
                  })}
              </div>

              {/* Custom Role Combiner */}
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', paddingTop: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#cbd5e1' }}>
                    Custom Role Combination:
                  </span>
                  <button
                    type="button"
                    onClick={() => setCustomMockSession(customRoles)}
                    style={{
                      background: 'rgba(168, 85, 247, 0.25)',
                      border: '1px solid rgba(168, 85, 247, 0.5)',
                      color: '#f3e8ff',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                    }}
                  >
                    Apply ({customRoles.length})
                  </button>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {ALL_APP_ROLE_OPTIONS.map((opt) => {
                    const checked = customRoles.includes(opt.role);
                    return (
                      <label
                        key={opt.role}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '10.5px',
                          padding: '3px 7px',
                          borderRadius: '999px',
                          cursor: 'pointer',
                          backgroundColor: checked ? 'rgba(163, 230, 53, 0.18)' : 'rgba(255,255,255,0.04)',
                          border: checked ? '1px solid rgba(163, 230, 53, 0.55)' : '1px solid rgba(255,255,255,0.08)',
                          color: checked ? '#bef264' : '#94a3b8',
                          margin: 0,
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleCustomRole(opt.role)}
                          style={{ width: 'auto', height: 'auto' }}
                        />
                        <span>{opt.role}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: QUICK PAGE NAVIGATOR */}
          {activeTab === 'routes' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <input
                type="text"
                value={routeSearch}
                onChange={(e) => setRouteSearch(e.target.value)}
                placeholder="Search routes, tabs, roles..."
                style={{
                  width: '100%',
                  padding: '6px 9px',
                  borderRadius: '8px',
                  fontSize: '11.5px',
                  backgroundColor: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#fff',
                  boxSizing: 'border-box',
                }}
              />

              <div style={{ display: 'flex', gap: '4px', overflowX: 'auto', paddingBottom: '2px' }}>
                {ROUTE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setRouteCategory(cat)}
                    style={{
                      padding: '3px 8px',
                      borderRadius: '999px',
                      fontSize: '10.5px',
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      cursor: 'pointer',
                      backgroundColor: routeCategory === cat ? 'rgba(56, 189, 248, 0.22)' : 'rgba(255,255,255,0.04)',
                      color: routeCategory === cat ? '#7dd3fc' : '#94a3b8',
                      border: routeCategory === cat ? '1px solid #38bdf8' : '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {pendingRestrictedRoute && (
                <div
                  style={{
                    backgroundColor: 'rgba(245, 185, 66, 0.12)',
                    border: '1px solid rgba(245, 185, 66, 0.45)',
                    borderRadius: '8px',
                    padding: '8px',
                    fontSize: '11px',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#FACC15', marginBottom: '3px' }}>
                    🔒 Restricted Route: {pendingRestrictedRoute.path}
                  </div>
                  <div style={{ color: '#e2e8f0', marginBottom: '6px' }}>
                    Requires: {pendingRestrictedRoute.permissionSummary}
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleSwitchAndNavigate(pendingRestrictedRoute)}
                      style={{
                        background: '#FACC15',
                        color: '#111',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '4px 8px',
                        fontSize: '10.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Switch to {MOCK_PROFILES[pendingRestrictedRoute.recommendedRole].badge} &amp; Open
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = pendingRestrictedRoute.path;
                        setPendingRestrictedRoute(null);
                        navigate(target);
                      }}
                      style={{
                        background: 'rgba(255,255,255,0.08)',
                        color: '#cbd5e1',
                        border: '1px solid rgba(255,255,255,0.16)',
                        borderRadius: '6px',
                        padding: '4px 8px',
                        fontSize: '10.5px',
                        cursor: 'pointer',
                      }}
                    >
                      Open Anyway (Test Guard)
                    </button>
                  </div>
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  maxHeight: '220px',
                  overflowY: 'auto',
                  paddingRight: '2px',
                }}
              >
                {filteredRoutes.map((r) => {
                  const currentFull = `${location.pathname}${location.search}`;
                  const isActive = currentFull === r.path || (location.pathname === r.path && !r.path.includes('?'));
                  const allowed = canUserAccessRoute(user, r.path);
                  return (
                    <button
                      key={r.path}
                      type="button"
                      onClick={() => handleRouteSelect(r)}
                      style={{
                        padding: '6px 8px',
                        borderRadius: '7px',
                        textAlign: 'left',
                        backgroundColor: isActive ? 'rgba(54, 201, 143, 0.18)' : 'rgba(255,255,255,0.03)',
                        color: isActive ? '#36C98F' : '#e2e8f0',
                        border: isActive ? '1px solid rgba(54, 201, 143, 0.45)' : '1px solid rgba(255,255,255,0.06)',
                        cursor: 'pointer',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '11px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {allowed ? '' : '🔒 '}{r.label}
                        </div>
                        <div style={{ fontSize: '10px', color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {r.path} · {r.permissionSummary}
                        </div>
                      </div>
                      <span style={{ fontSize: '10px', color: '#7dd3fc', flexShrink: 0 }}>
                        {r.category}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: SCENARIOS */}
          {activeTab === 'scenarios' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#cbd5e1' }}>
                Select Application Scenario:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                {SCENARIOS.map((sc) => {
                  const isSelected = sc.key === activeScenario;
                  return (
                    <button
                      key={sc.key}
                      type="button"
                      onClick={() => setActiveMockScenario(sc.key)}
                      style={{
                        padding: '4px 9px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 600,
                        backgroundColor: isSelected ? 'rgba(214, 166, 0, 0.2)' : 'rgba(255,255,255,0.04)',
                        color: isSelected ? sc.color : '#94a3b8',
                        border: isSelected ? `1px solid ${sc.color}` : '1px solid rgba(255,255,255,0.08)',
                        cursor: 'pointer',
                      }}
                    >
                      {sc.label}
                    </button>
                  );
                })}
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', margin: '4px 0 0', fontSize: '11px', color: '#94a3b8', cursor: envConfig.appMode === 'mock' ? 'pointer' : 'not-allowed' }}>
                <input
                  type="checkbox"
                  checked={mockActive}
                  disabled={envConfig.appMode !== 'mock'}
                  onChange={handleToggleMock}
                  style={{ width: 'auto', height: 'auto' }}
                />
                <span>Mock API Transport Active</span>
              </label>
            </div>
          )}

          {/* Footer controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderTop: '1px solid rgba(255,255,255,0.08)',
              paddingTop: '8px',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              onClick={() => {
                resetMockState();
                setActiveMockScenario('default');
              }}
              style={{
                background: 'rgba(56, 189, 248, 0.14)',
                border: '1px solid rgba(56, 189, 248, 0.35)',
                color: '#38BDF8',
                fontSize: '11px',
                fontWeight: 600,
                padding: '4px 9px',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              Reset Mock Data
            </button>
            <button
              type="button"
              onClick={() => {
                clearMockSessionStorage();
                window.location.reload();
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#f87171',
                fontSize: '11px',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Reset Session
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
