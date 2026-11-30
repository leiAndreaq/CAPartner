import { useCallback, useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import { listAlerts } from '../api';
import { useAlerts } from '../alertsWatcher';
import { ALERT_STATUS_LABELS, ALERT_TYPE_LABELS, formatDateTime } from '../format';
import { alertsPageStyles as s } from './AlertsPage.style';

const STATUS_FILTERS = [
  { label: 'All', value: '', icon: 'lucide:layers' },
  { label: 'Open', value: 'open', icon: 'lucide:radio' },
  { label: 'New', value: 'new', icon: 'lucide:bell-dot' },
  { label: 'Acknowledged', value: 'acknowledged', icon: 'lucide:eye' },
  { label: 'Resolved', value: 'resolved', icon: 'lucide:check-check' },
];

const TYPE_FILTERS = [
  { label: 'All types', value: '' },
  { label: 'SOS', value: 'sos' },
  { label: 'Health', value: 'health' },
  { label: 'Connection', value: 'connection' },
  { label: 'Device', value: 'device' },
  { label: 'Camera', value: 'camera' },
];

const POLL_MS = 5000;

function getTypeVisuals(alertType) {
  switch (alertType) {
    case 'sos':
      return {
        icon: 'lucide:siren',
        iconBox: s.typeIconRed,
        badge: s.typeBadgeRed,
      };
    case 'health':
      return {
        icon: 'lucide:heart-pulse',
        iconBox: s.typeIconAmber,
        badge: s.typeBadgeAmber,
      };
    case 'connection':
      return {
        icon: 'lucide:wifi-off',
        iconBox: s.typeIconSky,
        badge: s.typeBadgeSky,
      };
    case 'camera':
      return {
        icon: 'lucide:video-off',
        iconBox: s.typeIconRed,
        badge: s.typeBadgeRed,
      };
    default:
      return {
        icon: 'lucide:smartphone',
        iconBox: s.typeIconSlate,
        badge: s.typeBadgeSlate,
      };
  }
}

function getStatusBadgeClass(alertStatus) {
  if (alertStatus === 'resolved') return s.statusResolved;
  if (alertStatus === 'acknowledged') return s.statusAck;
  return s.statusNew;
}

// ALERTS PAGE: every alert from the phones, newest first, with the admin's actions.
export default function AlertsPage({ onTabChange, onLogout, onSessionEnded, onOpenEnforcer }) {
  const watcher = useAlerts();
  const [status, setStatus] = useState('');
  const [type, setType] = useState('');
  const [alerts, setAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState('');

  const handleError = useCallback(
    (err) => {
      if (err.status === 401 && onSessionEnded) {
        onSessionEnded('Your login ended. Please log in again.');
        return;
      }
      setNotice({ type: 'error', text: err.message });
    },
    [onSessionEnded]
  );

  const load = useCallback(async () => {
    try {
      const data = await listAlerts({ status, type, limit: 200 });
      setAlerts(data.alerts);
    } catch (err) {
      handleError(err);
    } finally {
      setIsLoading(false);
    }
  }, [status, type, handleError]);

  // LOAD NOW, THEN EVERY FEW SECONDS SO NEW ALERTS APPEAR WITHOUT RELOADING
  useEffect(() => {
    let cancelled = false;
    const tick = () => {
      if (!cancelled) load();
    };
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, POLL_MS);
    return () => {
      cancelled = true;
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);

  const act = async (alert, action, label) => {
    setBusy(`${action}-${alert.id}`);
    const problem = await watcher[action](alert.id);
    setBusy('');
    setNotice(
      problem
        ? { type: 'error', text: problem }
        : { type: 'success', text: `${label}: alert #${alert.id}.` }
    );
    await load();
  };

  const summary = watcher?.summary || { open: 0, unacknowledged: 0, unread: 0 };

  const getTabCount = (val) => {
    if (val === 'open') return summary.open;
    if (val === 'new') return summary.unacknowledged;
    return null;
  };

  return (
    <div className={s.page}>
      <Navbar activeTab="Alerts" onTabChange={onTabChange} onLogout={onLogout} />

      <main className={s.main}>
        <div className={s.container}>
          {/* PAGE HEADER */}
          <div className={s.header}>
            <div>
              <h1 className={s.title}>Alerts</h1>
              <p className={s.subtitle}>
                SOS and health alerts from the enforcers. Updates every 5 seconds.
              </p>
            </div>

            <span className={s.liveSyncPill}>
              <span className={s.liveSyncDot} />
              <span>Auto-sync · 5s</span>
            </span>
          </div>

          {/* 3-COLUMN FOREST-GREEN SUMMARY CARDS (ICON ON RIGHT) */}
          <div className={s.statsGrid}>
            <div className={s.statCard}>
              <div>
                <div className={s.statLabel}>Open alerts</div>
                <div className={s.statValueWhite}>{summary.open}</div>
                <div className={s.statSub}>Active unresolved incidents</div>
              </div>
              <span className={s.statIconWrapGreen}>
                <Icon icon="lucide:bell-ring" width="22" height="22" />
              </span>
            </div>

            <div className={s.statCard}>
              <div>
                <div className={s.statLabel}>Waiting for acknowledgement</div>
                <div className={s.statValueRed}>{summary.unacknowledged}</div>
                <div className={s.statSub}>Requires immediate response</div>
              </div>
              <span className={s.statIconWrapRed}>
                <Icon icon="lucide:alert-octagon" width="22" height="22" />
              </span>
            </div>

            <div className={s.statCard}>
              <div>
                <div className={s.statLabel}>Unread by you</div>
                <div className={s.statValueAmber}>{summary.unread}</div>
                <div className={s.statSub}>New incoming notifications</div>
              </div>
              <span className={s.statIconWrapAmber}>
                <Icon icon="lucide:mail-warning" width="22" height="22" />
              </span>
            </div>
          </div>

          {/* ENHANCED SUBHEADER FILTER BAR */}
          <div className={s.toolbarCard}>
            <div className={s.segmentedGroup} role="tablist" aria-label="Filter by status">
              {STATUS_FILTERS.map((f) => {
                const isActive = status === f.value;
                const count = getTabCount(f.value);
                return (
                  <button
                    key={f.label}
                    type="button"
                    onClick={() => setStatus(f.value)}
                    className={`${s.tabBase} ${isActive ? s.tabActive : s.tabInactive}`}
                  >
                    <Icon icon={f.icon} width="15" height="15" />
                    <span>{f.label}</span>
                    {count !== null && (
                      <span className={isActive ? s.tabBadgeActive : s.tabBadgeInactive}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className={s.typeFilterWrap}>
              <span className={s.typeFilterLabel}>
                <Icon icon="lucide:filter" width="14" height="14" />
                <span>Category</span>
              </span>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                aria-label="Filter by type"
                className={s.typeSelect}
              >
                {TYPE_FILTERS.map((f) => (
                  <option key={f.label} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* FEEDBACK NOTICE */}
          {notice && (
            <div
              role={notice.type === 'error' ? 'alert' : 'status'}
              className={`${s.noticeBase} ${
                notice.type === 'error' ? s.noticeError : s.noticeSuccess
              }`}
            >
              <span className={s.noticeText}>
                <Icon
                  icon={notice.type === 'error' ? 'lucide:circle-alert' : 'lucide:check-circle'}
                  width="18"
                  height="18"
                />
                <span>{notice.text}</span>
              </span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Close message"
                className={s.noticeClose}
              >
                ✕
              </button>
            </div>
          )}

          {/* 2-COLUMN INCIDENT CARDS GRID */}
          {alerts.length === 0 ? (
            <div className={s.emptyBox}>
              {isLoading ? 'Loading alerts...' : 'No alerts here.'}
            </div>
          ) : (
            <div className={s.cardsGrid}>
              {alerts.map((a) => {
                const visuals = getTypeVisuals(a.type);
                const hasPosition = a.latitude !== null && a.longitude !== null;
                const isUrgentSos = a.type === 'sos' && a.status === 'new';

                return (
                  <article
                    key={a.id}
                    className={`${s.cardBase} ${
                      isUrgentSos ? s.cardSosPulse : s.cardDefaultBorder
                    } ${!a.isRead ? s.cardUnreadTint : ''}`}
                  >
                    {/* CARD TOP HEADER */}
                    <div className={s.cardHead}>
                      <div className={s.cardHeadLeft}>
                        <span className={`${s.typeIconBase} ${visuals.iconBox}`}>
                          <Icon icon={visuals.icon} width="20" height="20" />
                        </span>

                        <div className="min-w-0">
                          <div className={s.badgesRow}>
                            <span className={`${s.typeBadgeBase} ${visuals.badge}`}>
                              {ALERT_TYPE_LABELS[a.type] || a.type}
                            </span>
                            <span className={`${s.statusBadgeBase} ${getStatusBadgeClass(a.status)}`}>
                              {ALERT_STATUS_LABELS[a.status] || a.status}
                            </span>
                            {!a.isRead && (
                              <span className={s.unreadPill}>● Unread</span>
                            )}
                          </div>
                          <h2 className={s.cardTitle}>{a.title}</h2>
                        </div>
                      </div>

                      <div className={s.cardTimestamp}>
                        <div>#{a.id}</div>
                        <div className="mt-0.5">{formatDateTime(a.occurredAt)}</div>
                      </div>
                    </div>

                    {/* CARD MIDDLE BODY: 2x2 TELEMETRY & CONTEXT GRID */}
                    <div className={s.cardBody}>
                      <div className={s.telemetryGrid}>
                        <div className={s.infoTile}>
                          <div className={s.infoLabel}>
                            <Icon icon="lucide:shield-user" width="13" height="13" />
                            <span>ENFORCER</span>
                          </div>
                          <div className={s.infoValue}>
                            {a.enforcer?.fullName || '—'}
                            {a.capCode ? ` · ${a.capCode}` : ''}
                          </div>
                        </div>

                        <div className={s.infoTile}>
                          <div className={s.infoLabel}>
                            <Icon icon="lucide:activity" width="13" height="13" />
                            <span>VITALS</span>
                          </div>
                          <div className={s.infoValue}>
                            {a.heartRateBpm ?? '—'} BPM · {a.bodyTempC ?? '—'} °C
                          </div>
                        </div>

                        <div className={s.infoTile}>
                          <div className={s.infoLabel}>
                            <Icon icon="lucide:map-pin" width="13" height="13" />
                            <span>LOCATION</span>
                          </div>
                          <div className={s.infoValue}>
                            {a.locationText ||
                              (hasPosition
                                ? `${a.latitude.toFixed(5)}, ${a.longitude.toFixed(5)}`
                                : 'Not sent')}
                            {hasPosition && (
                              <a
                                href={`https://www.openstreetmap.org/?mlat=${a.latitude}&mlon=${a.longitude}#map=18/${a.latitude}/${a.longitude}`}
                                target="_blank"
                                rel="noreferrer"
                                className={s.mapLink}
                              >
                                Map ↗
                              </a>
                            )}
                          </div>
                        </div>

                        <div className={s.infoTile}>
                          <div className={s.infoLabel}>
                            <Icon icon="lucide:clipboard-check" width="13" height="13" />
                            <span>HANDLED</span>
                          </div>
                          <div className={s.infoValue}>
                            {a.acknowledgedBy
                              ? `Ack by ${a.acknowledgedBy}, ${formatDateTime(a.acknowledgedAt)}`
                              : 'Not acknowledged'}
                            {a.responderDispatched && (
                              <div className={s.dispatchNote}>
                                Responder dispatched {formatDateTime(a.responderDispatchedAt)}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {a.detail && <p className={s.detailBanner}>{a.detail}</p>}
                    </div>

                    {/* CARD BOTTOM ACTION FOOTER */}
                    <div className={s.cardFooter}>
                      <div className={s.primaryActions}>
                        {a.status === 'new' && (
                          <button
                            type="button"
                            disabled={busy !== ''}
                            onClick={() => act(a, 'acknowledge', 'Acknowledged')}
                            className={s.btnAck}
                          >
                            <Icon icon="lucide:check" width="15" height="15" />
                            <span>Acknowledge</span>
                          </button>
                        )}

                        {!a.responderDispatched && a.status !== 'resolved' && (
                          <button
                            type="button"
                            disabled={busy !== ''}
                            onClick={() => act(a, 'dispatch', 'Responder dispatched')}
                            className={s.btnDispatch}
                          >
                            <Icon icon="lucide:ambulance" width="15" height="15" />
                            <span>Responder dispatched</span>
                          </button>
                        )}

                        {a.status !== 'resolved' && (
                          <button
                            type="button"
                            disabled={busy !== ''}
                            onClick={() => act(a, 'resolve', 'Resolved')}
                            className={s.btnResolve}
                          >
                            <Icon icon="lucide:circle-check-big" width="15" height="15" />
                            <span>Resolve</span>
                          </button>
                        )}
                      </div>

                      <div className={s.secondaryActions}>
                        {!a.isRead && (
                          <button
                            type="button"
                            disabled={busy !== ''}
                            onClick={() => act(a, 'markRead', 'Marked as read')}
                            className={s.btnGhost}
                          >
                            <span>Mark as read</span>
                          </button>
                        )}

                        {a.enforcer && onOpenEnforcer && (
                          <button
                            type="button"
                            onClick={() => onOpenEnforcer(a.enforcer.id)}
                            className={s.btnEnforcer}
                          >
                            <Icon icon="lucide:user" width="14" height="14" />
                            <span>View enforcer</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}