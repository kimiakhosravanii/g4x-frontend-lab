import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getFrontendEnvConfig, isDevToolbarEnabled } from '../../config/env';
import {
  getActiveMockRole,
  setActiveMockRole,
  getActiveMockScenario,
  setActiveMockScenario,
  isMockModeActive,
  setMockModeActive,
  resetMockState,
  MockScenarioKey,
  EVENT_MOCK_ROLE_CHANGED,
  EVENT_MOCK_STATUS_CHANGED,
  EVENT_MOCK_SCENARIO_CHANGED,
} from '../../mock/mockManager';
import { MOCK_PROFILES, MockRoleKey } from '../../mock/mockProfiles';

const SCENARIOS: Array<{ key: MockScenarioKey; label: string; color: string }> = [
  { key: 'default', label: 'Default', color: '#36C98F' },
  { key: 'empty', label: 'Empty', color: '#38BDF8' },
  { key: 'loading', label: 'Loading (2.2s)', color: '#F5B942' },
  { key: 'error', label: 'API Error (500)', color: '#F87171' },
  { key: 'forbidden', label: 'Forbidden (403)', color: '#A78BFA' },
];

const LAB_ROUTES: Array<{ label: string; path: string }> = [
  { label: 'Home (/)', path: '/' },
  { label: 'Rules (/rules)', path: '/rules' },
  { label: 'Privacy (/privacy)', path: '/privacy' },
  { label: 'Dashboard', path: '/dashboard' },
  { label: 'Wallet', path: '/wallet' },
  { label: 'Withdraw', path: '/withdraw' },
  { label: 'Profile', path: '/profile' },
  { label: 'Profile KYC', path: '/profile/kyc' },
  { label: 'Booster Hub', path: '/booster/settings' },
  { label: 'Advertiser', path: '/advertiser' },
  { label: 'Exchange', path: '/exchange' },
  { label: 'Exchange Dash', path: '/exchange/dashboard' },
  { label: 'Orders', path: '/orders' },
  { label: 'Staff', path: '/staff' },
  { label: 'Management', path: '/management' },
  { label: 'KYC Review', path: '/KYCreview' },
  { label: 'Admin Hub', path: '/admin' },
  { label: 'Owner Portal', path: '/owner' },
  { label: 'Owner Finance', path: '/owner/finance' },
  { label: 'Owner Exchange', path: '/owner/exchange' },
  { label: 'Discord Cmds', path: '/discord-commands' },
];

export const DevToolbar: React.FC = () => {
  const toolbarAllowed = isDevToolbarEnabled();
  const envConfig = getFrontendEnvConfig();

  const [isExpanded, setIsExpanded] = useState(false);
  const [activeRole, setActiveRoleState] = useState<MockRoleKey>(getActiveMockRole());
  const [activeScenario, setActiveScenarioState] = useState<MockScenarioKey>(getActiveMockScenario());
  const [mockActive, setMockActiveState] = useState<boolean>(isMockModeActive());
  const navigate = useNavigate();
  const location = useLocation();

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

    window.addEventListener(EVENT_MOCK_ROLE_CHANGED, handleRoleChange);
    window.addEventListener(EVENT_MOCK_STATUS_CHANGED, handleStatusChange);
    window.addEventListener(EVENT_MOCK_SCENARIO_CHANGED, handleScenarioChange);

    return () => {
      window.removeEventListener(EVENT_MOCK_ROLE_CHANGED, handleRoleChange);
      window.removeEventListener(EVENT_MOCK_STATUS_CHANGED, handleStatusChange);
      window.removeEventListener(EVENT_MOCK_SCENARIO_CHANGED, handleScenarioChange);
    };
  }, [toolbarAllowed]);

  if (!toolbarAllowed) {
    return null;
  }

  const currentProfile = MOCK_PROFILES[activeRole] || MOCK_PROFILES.owner;

  const handleToggleMock = () => {
    if (envConfig.appMode !== 'mock') return;
    const next = !mockActive;
    setMockModeActive(next);
    window.location.reload();
  };

  return (
    <div
      data-testid="dev-toolbar"
      style={{
        position: 'fixed',
        bottom: '16px',
        right: '16px',
        zIndex: 99999,
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '12.5px',
      }}
    >
      {!isExpanded ? (
        <button
          type="button"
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
          title="Open G4X Frontend Lab DevToolbar"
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
            width: '410px',
            maxWidth: '94vw',
            maxHeight: '86vh',
            overflowY: 'auto',
            backgroundColor: '#13101c',
            border: '1px solid rgba(124, 58, 237, 0.45)',
            borderRadius: '16px',
            boxShadow: '0 16px 44px rgba(0,0,0,0.75)',
            color: '#e2e8f0',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              paddingBottom: '10px',
            }}
          >
            <div>
              <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#fff' }}>
                🛠️ G4X Frontend Lab Toolbar
              </h4>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                Mode: <strong style={{ color: '#D6A600' }}>{envConfig.appMode}</strong> · Dev-only (excluded from prod)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsExpanded(false)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                cursor: 'pointer',
                fontSize: '16px',
                padding: '4px',
              }}
              aria-label="Close DevToolbar"
            >
              ✕
            </button>
          </div>

          {/* Active Profile Info */}
          <div
            style={{
              backgroundColor: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.07)',
              borderRadius: '10px',
              padding: '10px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>Active Simulated Session:</span>
              <span style={{ fontWeight: 700, color: '#D6A600' }}>{currentProfile.badge}</span>
            </div>
            <div style={{ fontSize: '11px', color: '#cbd5e1', lineHeight: 1.4 }}>
              {currentProfile.description}
            </div>
          </div>

          {/* Role Switcher */}
          <div>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px' }}>
              Switch Simulated Role / Session:
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
              {(Object.keys(MOCK_PROFILES) as MockRoleKey[]).map((roleKey) => {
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
          </div>

          {/* Mock Scenario Switcher */}
          <div>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px' }}>
              Mock Data Scenario:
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
          </div>

          {/* Route Quick Jump */}
          <div>
            <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#cbd5e1', marginBottom: '6px' }}>
              Navigate Routes:
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '5px',
                maxHeight: '140px',
                overflowY: 'auto',
                paddingRight: '4px',
              }}
            >
              {LAB_ROUTES.map((r) => {
                const isActive = location.pathname === r.path;
                return (
                  <button
                    key={r.path}
                    type="button"
                    onClick={() => navigate(r.path)}
                    style={{
                      padding: '5px 8px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      textAlign: 'left',
                      backgroundColor: isActive ? 'rgba(54, 201, 143, 0.2)' : 'rgba(255,255,255,0.03)',
                      color: isActive ? '#36C98F' : '#cbd5e1',
                      border: isActive ? '1px solid rgba(54, 201, 143, 0.45)' : '1px solid rgba(255,255,255,0.05)',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer controls */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderTop: '1px solid rgba(255,255,255,0.08)',
              paddingTop: '10px',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', margin: 0, fontSize: '11px', color: '#94a3b8', cursor: envConfig.appMode === 'mock' ? 'pointer' : 'not-allowed' }}>
              <input
                type="checkbox"
                checked={mockActive}
                disabled={envConfig.appMode !== 'mock'}
                onChange={handleToggleMock}
                style={{ width: 'auto', height: 'auto' }}
              />
              <span>Mock Transport</span>
            </label>

            <div style={{ display: 'flex', gap: '10px' }}>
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
                  localStorage.removeItem('g4x_mock_enabled');
                  localStorage.removeItem('g4x_mock_role');
                  localStorage.removeItem('g4x_mock_scenario');
                  resetMockState();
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
        </div>
      )}
    </div>
  );
};
