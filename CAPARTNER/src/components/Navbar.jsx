import { useState, useEffect, useRef } from 'react';
import { Icon } from '@iconify/react';
import { loadSession } from '../api';
import { useAlerts } from '../alertsWatcher';
import ConfirmDialog from './ConfirmDialog';
import GatewayToast from './GatewayToast';
import { ALERT_TYPE_LABELS, alertTone, formatDateTime } from '../format';
import { navbarStyles as s } from './Navbar.style';

const capLogo = new URL('../assets/CAP LOGO.png', import.meta.url).href;

const NAV_ITEMS = [
  { name: 'Overview', icon: 'lucide:layout-grid' },
  { name: 'Monitoring', icon: 'lucide:monitor' },
  { name: 'Camera', icon: 'lucide:video' },
  { name: 'Activity Log', icon: 'lucide:activity', short: 'Activity' },
  { name: 'Alerts', icon: 'lucide:alert-triangle' },
  { name: 'Settings', icon: 'lucide:settings' },
];

const ALERT_FILTERS = [
  { label: 'All', type: null },
  { label: 'SOS', type: 'sos' },
  { label: 'Health', type: 'health' },
  { label: 'Connection', type: 'connection' },
  { label: 'Device', type: 'device' },
];

const ALERT_ICONS = {
  sos: 'lucide:siren',
  health: 'lucide:heart-pulse',
  connection: 'lucide:wifi-off',
  device: 'lucide:battery-low',
  camera: 'lucide:video',
};

const STATUS_WORDS = { new: 'Waiting', acknowledged: 'Acknowledged', resolved: 'Resolved' };

function adminIdentity() {
  const name = loadSession()?.admin?.fullName || 'System Admin';
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  return { name, initials: initials || 'SA' };
}

export default function Navbar({ activeTab = 'Overview', onTabChange, userRole = 'System Administrator', onLogout }) {
  const identity = adminIdentity();
  const watcher = useAlerts();
  const [openMenu, setOpenMenu] = useState(null); // 'alerts' | 'profile' | null
  const [alertFilter, setAlertFilter] = useState(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const actionsRef = useRef(null);

  useEffect(() => {
    const onClick = (event) => {
      if (actionsRef.current && !actionsRef.current.contains(event.target)) setOpenMenu(null);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const go = (name) => {
    setOpenMenu(null);
    if (onTabChange && name !== activeTab) onTabChange(name);
  };

  const summary = watcher?.summary || { open: 0, unacknowledged: 0, unread: 0 };
  const waitingSos = (watcher?.alerts || []).some((a) => a.type === 'sos' && a.status === 'new');
  const alertItems = (watcher?.alerts || []).filter((a) => !alertFilter || a.type === alertFilter).slice(0, 20);
  const hasUnread = (watcher?.alerts || []).some((a) => !a.isRead);

  const markAllRead = () => {
    (watcher?.alerts || []).filter((a) => !a.isRead).forEach((a) => watcher.markRead(a.id));
  };

  const tabCount = (name) => (name === 'Alerts' && summary.open > 0 ? summary.open : 0);

  return (
    <>
      {/* DESKTOP LEFT SIDEBAR */}
      <aside className={s.sidebar} aria-label="Workspace Navigation">
        <div className={s.sidebarTop}>
          <button
            type="button"
            className={s.brandBtn}
            onClick={() => go('Overview')}
            aria-label="CAPartner, go to Overview"
          >
            <span className={s.logoWrap}>
              <img src={capLogo} alt="CAPartner Logo" className={s.logo} />
            </span>
            <div className={s.brandTextWrap}>
              <div className={s.brandName}>CAPartner</div>
              <div className={s.brandTagline}>
                CAPARTNER SA KALUSUGAN
                <br />
                AT SA KALIGTASAN
              </div>
            </div>
          </button>

          <div className={s.sectionLabel}>WORKSPACE</div>

          <nav className={s.navList} aria-label="Main">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.name;
              const count = tabCount(item.name);
              return (
                <button
                  key={item.name}
                  type="button"
                  className={`${s.navItemBase} ${isActive ? s.navItemActive : s.navItemInactive}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => go(item.name)}
                >
                  <span className={s.navItemLeft}>
                    <span className={s.navIconSlot}>
                      <Icon icon={item.icon} width="18" height="18" />
                    </span>
                    <span className="truncate">{item.name}</span>
                  </span>
                  {count > 0 && <span className={s.navBadge}>{count > 99 ? '99+' : count}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* BOTTOM STATUS (ABOVE LINE) & ADMIN INFO (BELOW LINE) */}
        <div className={s.sidebarFooterWrap}>
          <div className={s.statusSection}>
            <div className={s.statusBox}>
              <span className={s.statusIconWrap}>
                <Icon icon="lucide:check-circle-2" width="16" height="16" />
              </span>
              <div className="min-w-0">
                <div className={s.statusTitle}>All systems operational</div>
                <div className={s.statusSub}>Last check: just now</div>
              </div>
            </div>
          </div>

          <div className={s.sidebarBottom}>
            <div className={s.sidebarProfile}>
              <span className={s.sidebarAvatar}>{identity.initials}</span>
              <div className="min-w-0">
                <div className={s.sidebarUserName}>{identity.name}</div>
                <div className={s.sidebarUserRole}>{userRole}</div>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* FIXED TOP BREADCRUMB & STATUS HEADER */}
      <header className={s.topBar}>
        <div className={s.topBarInner}>
          {/* Desktop Breadcrumb */}
          <div className="hidden lg:flex items-center gap-2">
            <button type="button" className={s.breadcrumbRoot} onClick={() => go('Overview')}>
              CAPartner
            </button>
            <span className={s.breadcrumbSep}>/</span>
            <span className={s.breadcrumbCurrent}>{activeTab}</span>
          </div>

          {/* Mobile Brand */}
          <button type="button" className={s.mobileBrand} onClick={() => go('Overview')}>
            <img src={capLogo} alt="" className={s.mobileLogo} />
            <span className={s.mobileTitle}>CAPartner</span>
          </button>

          {/* Right Status + Bell + Profile */}
          <div className={s.topActions} ref={actionsRef}>
            <span className={s.onlinePill}>
              <span className={s.onlineDot} />
              All services online
            </span>

            <button
              type="button"
              className={`${s.bellBtnBase} ${waitingSos ? s.bellBtnUrgent : s.bellBtnNormal}`}
              aria-label={`Notifications, ${summary.open} open alerts`}
              aria-expanded={openMenu === 'alerts'}
              onClick={() => setOpenMenu(openMenu === 'alerts' ? null : 'alerts')}
            >
              <span className="inline-flex h-[17px] w-[17px] items-center justify-center">
                <Icon icon="lucide:bell" width="17" height="17" />
              </span>
              {summary.open > 0 && (
                <span className={s.bellBadge}>{summary.open > 99 ? '99+' : summary.open}</span>
              )}
            </button>

            <button
              type="button"
              className={s.profileTrigger}
              aria-label={`Account: ${identity.name}`}
              aria-expanded={openMenu === 'profile'}
              onClick={() => setOpenMenu(openMenu === 'profile' ? null : 'profile')}
            >
              <span className={s.topAvatar}>{identity.initials}</span>
              <span className={s.topUserText}>
                <span className={s.topUserName}>{identity.name}</span>
                <span className={s.topUserRole}>{userRole}</span>
              </span>
              <span className="hidden md:inline-flex h-[14px] w-[14px] items-center justify-center text-slate-400">
                <Icon icon="lucide:chevron-down" width="14" height="14" />
              </span>
            </button>

            {/* NOTIFICATIONS DROPDOWN */}
            {openMenu === 'alerts' && (
              <div className={s.alertsPanel} role="dialog" aria-label="Notifications">
                <div className={s.panelHeader}>
                  <span className={s.panelTitle}>Notifications</span>
                  <span className={s.panelSub}>
                    {summary.unacknowledged > 0
                      ? `${summary.unacknowledged} waiting`
                      : 'All acknowledged'}
                  </span>
                </div>
                <div className={s.chipsRow}>
                  {ALERT_FILTERS.map((f) => {
                    const isPressed = alertFilter === f.type;
                    return (
                      <button
                        key={f.label}
                        type="button"
                        className={`${s.chipBase} ${isPressed ? s.chipActive : s.chipInactive}`}
                        aria-pressed={isPressed}
                        onClick={() => setAlertFilter(f.type)}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>
                <div className={s.alertList}>
                  {alertItems.length === 0 && <div className={s.panelEmpty}>No alerts here.</div>}
                  {alertItems.map((a) => {
                    const tone = alertTone(a.type);
                    const pillTone =
                      a.status === 'new'
                        ? s.statusPillDanger
                        : a.status === 'acknowledged'
                        ? s.statusPillAttention
                        : s.statusPillNormal;

                    return (
                      <button
                        key={a.id}
                        type="button"
                        className={`${s.alertItemBase} ${a.isRead ? s.alertItemRead : s.alertItemUnread}`}
                        onClick={() => {
                          watcher?.markRead(a.id);
                          go('Alerts');
                        }}
                      >
                        <span
                          className={s.alertIcon}
                          style={{ background: tone.badgeBg, color: tone.badgeText }}
                        >
                          <Icon icon={ALERT_ICONS[a.type] || 'lucide:bell'} width="16" height="16" />
                        </span>
                        <span className={s.alertBody}>
                          <span className={s.alertTitle}>
                            {a.type === 'sos' ? 'SOS' : ALERT_TYPE_LABELS[a.type]} ·{' '}
                            {a.enforcer?.fullName || 'Unknown'}
                          </span>
                          <span className={s.alertDetail}>
                            {a.title}
                            {a.detail ? ` — ${a.detail}` : ''}
                          </span>
                          <span className={s.alertMeta}>
                            <span>{formatDateTime(a.occurredAt)}</span>
                            <span className={`${s.statusPillBase} ${pillTone}`}>
                              {STATUS_WORDS[a.status] || a.status}
                            </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className={s.panelFooter}>
                  <button
                    type="button"
                    className={s.markReadBtn}
                    onClick={markAllRead}
                    disabled={!hasUnread}
                  >
                    Mark all as read
                  </button>
                  <button type="button" className={s.openAlertsBtn} onClick={() => go('Alerts')}>
                    Open Alerts page
                  </button>
                </div>
              </div>
            )}

            {/* PROFILE DROPDOWN */}
            {openMenu === 'profile' && (
              <div className={s.profilePanel} role="dialog" aria-label="Account">
                <div className={s.profileHeader}>
                  <span className={s.profileAvatar}>{identity.initials}</span>
                  <span className="min-w-0">
                    <span className={s.profileName}>{identity.name}</span>
                    <span className={s.profileRole}>{userRole}</span>
                  </span>
                </div>
                <button type="button" className={s.settingsBtn} onClick={() => go('Settings')}>
                  <Icon icon="lucide:settings" width="15" /> Settings
                </button>
                <button
                  type="button"
                  className={s.logoutBtn}
                  onClick={() => {
                    setOpenMenu(null);
                    setShowLogoutModal(true);
                  }}
                >
                  <Icon icon="lucide:log-out" width="15" /> Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* SPACER FOR FIXED TOP HEADER */}
      <div className={s.topBarSpacer} aria-hidden="true" />

      {/* MOBILE BOTTOM MENU */}
      <nav className={s.bottomNav} aria-label="Main">
        {NAV_ITEMS.map((item) => {
          const count = tabCount(item.name);
          const isActive = activeTab === item.name;
          return (
            <button
              key={item.name}
              type="button"
              className={`${s.bottomTabBase} ${isActive ? s.bottomTabActive : s.bottomTabInactive}`}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => go(item.name)}
            >
              <span className="inline-flex h-[19px] w-[19px] items-center justify-center">
                <Icon icon={item.icon} width="19" height="19" />
              </span>
              <span>{item.short || item.name}</span>
              {count > 0 && <span className={s.bottomTabCount}>{count > 99 ? '99+' : count}</span>}
            </button>
          );
        })}
      </nav>

      <GatewayToast />

      {showLogoutModal && (
        <ConfirmDialog
          title="Log out?"
          text="You will stop receiving SOS alerts on this computer until you log in again."
          yesLabel="Log Out"
          noLabel="CANCEL"
          onYes={() => {
            setShowLogoutModal(false);
            if (onLogout) onLogout();
          }}
          onNo={() => setShowLogoutModal(false)}
        />
      )}
    </>
  );
}