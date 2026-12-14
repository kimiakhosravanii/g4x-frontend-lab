import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { isMockModeActive, isProdCompileTime } from '../config/env';
import {
  ALL_APP_ROLE_OPTIONS,
  MOCK_PROFILES,
  MockRoleKey,
  computePermissionsForRoles,
  getCustomMockRoles,
  getMockUser,
} from '../mock/mockProfiles';
import {
  getActiveMockRole,
  logoutMockSession,
  quickOwnerLogin,
  setActiveMockRole,
  setActiveMockScenario,
  setCustomMockSession,
} from '../mock/mockManager';
import {
  canUserAccessRoute,
  getDefaultDashboardForUser,
  matchRouteMeta,
} from '../mock/devRouteCatalog';

export const DevLoginPage: React.FC = () => {
  const { user, status, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const rawRedirect = searchParams.get('redirect') || '';
  const requestedRedirect =
    rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') && !rawRedirect.startsWith('/dev/login')
      ? rawRedirect
      : '';
  const requestedRouteMeta = useMemo(
    () => (requestedRedirect ? matchRouteMeta(requestedRedirect) : null),
    [requestedRedirect]
  );

  const [activeRoleKey, setActiveRoleKey] = useState<MockRoleKey>(() => getActiveMockRole());
  const [customRoles, setCustomRoles] = useState<string[]>(() => getCustomMockRoles());
  const [allowRestrictedRedirect, setAllowRestrictedRedirect] = useState(false);

  if (isProdCompileTime() || !isMockModeActive()) {
    return null;
  }

  const resolveDestination = (targetUser: ReturnType<typeof getMockUser>): string => {
    if (!targetUser) return '/';
    if (requestedRedirect) {
      if (allowRestrictedRedirect || canUserAccessRoute(targetUser, requestedRedirect)) {
        return requestedRedirect;
      }
    }
    return getDefaultDashboardForUser(targetUser);
  };

  const handleLoginWithRole = async (roleKey: MockRoleKey) => {
    if (roleKey === 'guest') {
      logoutMockSession();
      setActiveRoleKey('guest');
      await refreshUser();
      navigate('/');
      return;
    }

    setActiveMockScenario('default');
    if (roleKey === 'custom') {
      setCustomMockSession(customRoles);
    } else {
      setActiveMockRole(roleKey);
    }
    setActiveRoleKey(roleKey);
    await refreshUser();
    const simulatedUser = getMockUser(roleKey);
    navigate(resolveDestination(simulatedUser));
  };

  const handleQuickOwner = async () => {
    quickOwnerLogin();
    setActiveRoleKey('owner');
    await refreshUser();
    navigate(resolveDestination(getMockUser('owner')));
  };

  const toggleCustomRole = (role: string) => {
    setCustomRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const orderedRoleKeys: MockRoleKey[] = [
    'owner',
    'admin',
    'management',
    'staff',
    'booster',
    'advertiser',
    'exchanger',
    'booster_advertiser',
    'booster_exchanger',
    'staff_booster',
    'member',
    'guest',
  ];

  const customPermissionsPreview = computePermissionsForRoles(customRoles);

  return (
    <div style={{ minHeight: 'calc(100vh - 140px)', padding: '2.5rem 1.25rem 4rem' }}>
      <div className="container" style={{ maxWidth: '1220px' }}>
        {/* Header / Quick Owner Banner */}
        <div
          className="card-surface"
          style={{
            padding: '2rem',
            marginBottom: '1.75rem',
            borderLeft: '4px solid var(--accent-gold, #D6A600)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.25rem',
          }}
        >
          <div style={{ maxWidth: '720px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
              <span className="badge badge-yellow" style={{ fontSize: '0.72rem', fontWeight: 800 }}>
                🛠️ DEV-ONLY SIMULATED LOGIN
              </span>
              <span className="badge badge-purple" style={{ fontSize: '0.72rem' }}>
                Mock Mode · Zero Production Credentials
              </span>
            </div>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 900, margin: '0 0 0.5rem 0', color: '#fff' }}>
              G4X Development Role Simulator
            </h1>
            <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
              Select any simulated G4X account profile to initialize a local mock session without Discord OAuth or a running backend.
              All original route guards and authorization boundaries remain strictly enforced.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', minWidth: '240px' }}>
            <button
              type="button"
              data-testid="quick-owner-login"
              onClick={handleQuickOwner}
              className="btn btn-cta"
              style={{
                width: '100%',
                fontWeight: 800,
                padding: '0.85rem 1.25rem',
                boxShadow: '0 0 24px rgba(250, 204, 21, 0.35)',
              }}
            >
              ⚡ Quick Owner Login
            </button>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <Link to="/" className="btn btn-outline btn-sm" style={{ flex: 1, textAlign: 'center' }}>
                ← Public Home
              </Link>
              {status === 'authenticated' && user && (
                <button
                  type="button"
                  onClick={() => handleLoginWithRole('guest')}
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1, color: '#f87171' }}
                >
                  Sign Out
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Requested Redirect Notice */}
        {requestedRedirect && (
          <div
            className="card-surface"
            style={{
              padding: '1rem 1.25rem',
              marginBottom: '1.5rem',
              border: '1px solid rgba(56, 189, 248, 0.4)',
              backgroundColor: 'rgba(14, 165, 233, 0.08)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
            }}
          >
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#7dd3fc' }}>
                Requested Protected Route: <code style={{ color: '#fff' }}>{requestedRedirect}</code>
              </div>
              <div style={{ fontSize: '0.78rem', color: '#cbd5e1', marginTop: '0.2rem' }}>
                {requestedRouteMeta
                  ? `Required permissions: ${requestedRouteMeta.permissionSummary}`
                  : 'Authenticated session required.'}
                {' '}Choosing a role without access redirects to its default dashboard unless you opt in below.
              </div>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.78rem', color: '#cbd5e1', cursor: 'pointer', margin: 0 }}>
              <input
                type="checkbox"
                checked={allowRestrictedRedirect}
                onChange={(e) => setAllowRestrictedRedirect(e.target.checked)}
                style={{ width: 'auto', height: 'auto' }}
              />
              <span>Navigate to requested URL even if unauthorized (test guard)</span>
            </label>
          </div>
        )}

        {/* Current Session Status */}
        {status === 'authenticated' && user && (
          <div
            className="card-surface"
            style={{
              padding: '1rem 1.25rem',
              marginBottom: '1.5rem',
              border: '1px solid rgba(52, 211, 153, 0.35)',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '1rem',
            }}
          >
            <div>
              <span style={{ fontSize: '0.76rem', color: '#34d399', fontWeight: 800, textTransform: 'uppercase' }}>
                Active Simulated Session ({activeRoleKey})
              </span>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#fff', marginTop: '0.2rem' }}>
                {user.displayName || user.username} <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>({user.discordId})</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                Roles: <strong style={{ color: '#e2e8f0' }}>{user.roles.join(', ')}</strong> · KYC: <strong style={{ color: '#e2e8f0' }}>{user.kycStatus || 'verified'}</strong>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate(resolveDestination(user))}
              className="btn btn-primary btn-sm"
            >
              Continue to {resolveDestination(user)} →
            </button>
          </div>
        )}

        {/* Predefined Role Cards Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1rem',
            marginBottom: '1.75rem',
          }}
        >
          {orderedRoleKeys.map((roleKey) => {
            const profile = MOCK_PROFILES[roleKey];
            const isSelected = activeRoleKey === roleKey && (roleKey === 'guest' || status === 'authenticated');
            const canEnterRequested = requestedRedirect
              ? canUserAccessRoute(profile.user, requestedRedirect)
              : true;

            return (
              <div
                key={roleKey}
                className="card-surface"
                data-testid={`dev-login-card-${roleKey}`}
                style={{
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.9rem',
                  border: isSelected
                    ? '1px solid var(--accent-lime, #a3e635)'
                    : '1px solid var(--border-subtle)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <span style={{ fontSize: '1.05rem', fontWeight: 800, color: '#fff' }}>
                      {profile.badge}
                    </span>
                    {requestedRedirect && profile.user && (
                      <span
                        className={`badge ${canEnterRequested ? 'badge-green' : 'badge-yellow'}`}
                        style={{ fontSize: '0.68rem' }}
                      >
                        {canEnterRequested ? 'Permitted' : 'Restricted'}
                      </span>
                    )}
                  </div>

                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#e2e8f0', marginBottom: '0.35rem' }}>
                    {profile.label}
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.45, margin: '0 0 0.75rem 0' }}>
                    {profile.description}
                  </p>

                  {profile.user ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.73rem' }}>
                      <div style={{ color: '#cbd5e1' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Roles:</span>{' '}
                        {profile.user.roles.join(', ')}
                      </div>
                      <div style={{ color: '#cbd5e1' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Permissions:</span>{' '}
                        {profile.user.permissions && profile.user.permissions.length > 0
                          ? profile.user.permissions.join(', ')
                          : 'None (base member)'}
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.73rem', color: '#fca5a5' }}>
                      No session token · Protected routes redirect to `/dev/login`
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleLoginWithRole(roleKey)}
                  className={roleKey === 'owner' ? 'btn btn-cta btn-sm' : 'btn btn-primary btn-sm'}
                  style={{ width: '100%', fontWeight: 700 }}
                >
                  {roleKey === 'guest'
                    ? 'Browse as Guest (Unauthenticated)'
                    : `Sign In as ${profile.badge}`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Custom Role Combination Card */}
        <div
          className="card-surface"
          style={{
            padding: '1.5rem',
            border: activeRoleKey === 'custom' ? '1px solid var(--accent-lime)' : '1px solid rgba(168, 85, 247, 0.35)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0 0 0.25rem 0', color: '#fff' }}>
                🧩 Custom Multi-Role Combination
              </h2>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Compose any combination of actual G4X roles to inspect overlapping permissions and boundary guards.
              </p>
            </div>
            <button
              type="button"
              data-testid="dev-login-custom-submit"
              onClick={() => handleLoginWithRole('custom')}
              className="btn btn-cta btn-sm"
            >
              Sign In with Custom Roles ({customRoles.length})
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '0.6rem',
              marginBottom: '0.85rem',
            }}
          >
            {ALL_APP_ROLE_OPTIONS.map((opt) => {
              const checked = customRoles.includes(opt.role);
              return (
                <label
                  key={opt.role}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.55rem',
                    padding: '0.65rem 0.75rem',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    backgroundColor: checked ? 'rgba(124, 58, 237, 0.22)' : 'rgba(255, 255, 255, 0.03)',
                    border: checked ? '1px solid #8b5cf6' : '1px solid rgba(255, 255, 255, 0.08)',
                    margin: 0,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleCustomRole(opt.role)}
                    style={{ width: 'auto', height: 'auto', marginTop: '2px' }}
                  />
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#fff' }}>
                      {opt.label} <code style={{ fontSize: '0.7rem', color: '#c084fc' }}>({opt.role})</code>
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.35 }}>
                      {opt.summary}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>

          <div style={{ fontSize: '0.76rem', color: '#cbd5e1' }}>
            Derived Permissions:{' '}
            <strong>
              {customPermissionsPreview.length > 0 ? customPermissionsPreview.join(', ') : 'None'}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
};
