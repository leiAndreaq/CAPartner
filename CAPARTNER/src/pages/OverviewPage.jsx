import { useCallback, useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import { MapContainer, TileLayer, CircleMarker, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import Navbar from '../components/Navbar';
import { getOverview, listAudit, listMedia } from '../api';
import { useAlerts } from '../alertsWatcher';
import { formatDayClock, formatTime, timeAgo } from '../format';
import { overviewStyles as s } from './OverviewPage.style';

const asset = (name) => new URL(`../assets/overview/${name}`, import.meta.url).href;
const ICON = {
  arrowRightDark: asset('arrow-right-dark.svg'),
  arrowRightSmall: asset('arrow-right-small.svg'),
  cloudOff: asset('cloud-off.svg'),
  protect: asset('protect.png'),
  mediaImage: asset('media-image.png'),
};

const POLL_MS = 5000;
const DEFAULT_CENTER = [14.7534, 121.0437];

// Green = Active/Normal, Yellow = Needs Attention, Red = Offline
const STATUS = {
  normal: { label: 'Normal', dotColor: '#10b981' },
  attention: { label: 'Attention', dotColor: '#f59e0b' },
  offline: { label: 'Offline', dotColor: '#ef4444' },
};

function hasPosition(cap) {
  return cap.latitude !== null && cap.longitude !== null;
}

function lastUpdateText(value) {
  return value ? timeAgo(value) : 'No data yet';
}

function getInitials(name, fallback = 'EN') {
  if (!name) return fallback;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  if (parts.length >= 3) {
    return `${parts[0][0]}${parts[1][0]}${parts[2][0]}`.toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function typeLabel(type) {
  const text = type.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function FitToCaps({ caps }) {
  const map = useMap();
  const key = caps.filter(hasPosition).map((c) => `${c.latitude},${c.longitude}`).join('|');
  useEffect(() => {
    const points = caps.filter(hasPosition).map((c) => [c.latitude, c.longitude]);
    if (points.length === 1) map.setView(points[0], 16);
    if (points.length > 1) map.fitBounds(points, { padding: [40, 40], maxZoom: 17 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}

// LIVE MAP (used for both mini card map & full live map)
function CapsMap({ caps, interactive = true }) {
  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={15}
      className="h-full w-full"
      scrollWheelZoom={interactive}
      dragging={interactive}
      zoomControl={interactive}
      attributionControl={interactive}
    >
      <TileLayer
        attribution={
          interactive
            ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            : ''
        }
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitToCaps caps={caps} />
      {caps.filter(hasPosition).map((cap) => {
        const tone = STATUS[cap.status] || STATUS.offline;
        return (
          <CircleMarker
            key={cap.capCode}
            center={[cap.latitude, cap.longitude]}
            radius={interactive ? 10 : 7}
            pathOptions={{
              color: '#ffffff',
              weight: interactive ? 3 : 2.5,
              fillColor: tone.dotColor,
              fillOpacity: 1,
            }}
          >
            {interactive && (
              <Tooltip direction="top" offset={[0, -8]}>
                <b>{cap.capCode}</b>
                {cap.enforcer ? ` · ${cap.enforcer.fullName}` : ''}
                <br />
                {tone.label} · {lastUpdateText(cap.lastSyncAt)}
              </Tooltip>
            )}
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}

function EnforcerCard({ cap, index, onOpen }) {
  const statusKey = STATUS[cap.status] ? cap.status : 'offline';
  const statusInfo = STATUS[statusKey];
  const latest = cap.latest;
  const isOffline = statusKey === 'offline';

  const enforcerName = cap.enforcer ? cap.enforcer.fullName : 'Unassigned Cap';
  const initials = getInitials(cap.enforcer?.fullName, cap.capCode.slice(0, 2));
  const highHr = cap.attentionReasons?.includes('High heart rate');
  const highTemp = cap.attentionReasons?.includes('High body temperature');
  const lowBattery = cap.batteryPct !== null && cap.attentionReasons?.includes('Low battery');

  const internetOnline = cap.connection === 'internet';
  const loraOnline = cap.connection === 'internet' || cap.connection === 'lora';

  return (
    <article className={`${s.cardBase} ${s.cardTopTone[statusKey]}`}>
      <div className={s.cardBody}>
        {/* TOP HEADER: INITIALS, ENFORCER #, NAME, BADGE & STATUS PILL */}
        <div className={s.cardHead}>
          <div className={s.cardIdentity}>
            <div className={s.initialsBox[statusKey]}>{initials}</div>
            <div className="min-w-0">
              <div className={s.enforcerEyebrow}>ENFORCER {index + 1}</div>
              <h3 className={s.enforcerName}>{enforcerName}</h3>
              <div className={s.badgeRow}>
                <span className={s.badgeDot[statusKey]} />
                <span>Badge {cap.capCode}</span>
              </div>
            </div>
          </div>

          <span className={`${s.statusPillBase} ${s.statusPillTone[statusKey]}`}>
            <span className={s.statusPillDot} />
            {statusInfo.label}
          </span>
        </div>

        {/* ASSIGNED DEPLOYMENT POST */}
        <div className={s.postBox}>
          <div className={s.postLabel}>ASSIGNED DEPLOYMENT POST</div>
          <div className={s.postValueRow}>
            <Icon icon="lucide:circle-dot" width="14" height="14" className="shrink-0 text-slate-400" />
            <span className="truncate">{cap.enforcer?.sector || 'Unassigned Post'}</span>
          </div>
        </div>

        {/* 2x2 METRICS: HEART RATE, BODY TEMP, MOTION, BATTERY */}
        <div className={s.metricsGrid}>
          <div className={s.metricTile}>
            <div className={s.metricLabel}>HEART RATE</div>
            <div
              className={
                isOffline || latest?.heartRateBpm == null
                  ? s.metricValueMuted
                  : highHr
                  ? s.metricValueDanger
                  : s.metricValue
              }
            >
              {isOffline || latest?.heartRateBpm == null ? 'No data' : `${latest.heartRateBpm} BPM`}
            </div>
          </div>

          <div className={s.metricTile}>
            <div className={s.metricLabel}>BODY TEMP</div>
            <div
              className={
                isOffline || latest?.bodyTempC == null
                  ? s.metricValueMuted
                  : highTemp
                  ? s.metricValueDanger
                  : s.metricValue
              }
            >
              {isOffline || latest?.bodyTempC == null ? 'No data' : `${latest.bodyTempC} °C`}
            </div>
          </div>

          <div className={s.metricTile}>
            <div className={s.metricLabel}>MOTION</div>
            <div className={isOffline || !latest?.motion ? s.metricValueMuted : `${s.metricValue} capitalize`}>
              {isOffline || !latest?.motion ? 'No Signal' : latest.motion}
            </div>
          </div>

          <div className={s.metricTile}>
            <div className={s.metricLabel}>BATTERY</div>
            <div className={lowBattery ? s.metricValueDanger : s.metricValue}>
              {cap.batteryPct == null ? '—' : `${cap.batteryPct}%`}
            </div>
          </div>
        </div>

        {/* CURRENT / LAST KNOWN LOCATION */}
        <div className={s.locationBlock}>
          <div className={s.locationLabelRow}>
            <Icon icon="lucide:map-pin" width="12" height="12" className="text-slate-400" />
            <span>{isOffline ? 'LAST KNOWN LOCATION' : 'CURRENT LOCATION'}</span>
          </div>
          <div className={s.locationText}>
            {cap.enforcer?.sector || 'No location recorded yet'}
          </div>

          {/* INTERNET & LORA CONNECTIVITY DOTS */}
          <div className={s.connRow}>
            <span className={internetOnline ? s.connOnline : s.connOffline}>
              <span className={internetOnline ? s.connDotOnline : s.connDotOffline} />
              {internetOnline ? 'Internet Online' : 'Internet Offline'}
            </span>
            <span className={loraOnline ? s.connOnline : s.connOffline}>
              <span className={loraOnline ? s.connDotOnline : s.connDotOffline} />
              {loraOnline ? 'LoRa Online' : 'LoRa Offline'}
            </span>
          </div>
        </div>

        {/* EMBEDDED MINI MAP */}
        <div className={s.miniMapWrap}>
          {hasPosition(cap) ? (
            <CapsMap caps={[cap]} interactive={false} />
          ) : (
            <div className={s.noMap}>
              <Icon icon="lucide:map-pin-off" width="18" height="18" />
              <span>No GPS coordinates yet</span>
            </div>
          )}
        </div>

        {/* CARD FOOTER */}
        <div className={s.cardFooter}>
          {cap.attentionReasons?.length > 0 && (
            <span className={s.reasonText}>{cap.attentionReasons.join(' · ')}</span>
          )}
          <button
            type="button"
            className={s.openMonitorBtn}
            onClick={onOpen}
            disabled={!cap.enforcer}
          >
            <span>Open monitoring</span>
            <Icon icon="lucide:arrow-up-right" width="14" height="14" />
          </button>
        </div>
      </div>
    </article>
  );
}

function SkeletonCard() {
  return (
    <div className={s.skeletonCard}>
      <div className="flex items-center gap-3">
        <span className={`${s.skeletonBar} h-11 w-11`} />
        <div className="flex-1 space-y-2">
          <span className={`${s.skeletonBar} block h-3 w-20`} />
          <span className={`${s.skeletonBar} block h-4 w-36`} />
        </div>
      </div>
      <span className={`${s.skeletonBar} h-14 w-full`} />
      <div className="grid grid-cols-2 gap-2.5">
        <span className={`${s.skeletonBar} h-14 w-full`} />
        <span className={`${s.skeletonBar} h-14 w-full`} />
        <span className={`${s.skeletonBar} h-14 w-full`} />
        <span className={`${s.skeletonBar} h-14 w-full`} />
      </div>
      <span className={`${s.skeletonBar} h-[120px] w-full`} />
    </div>
  );
}

export default function OverviewPage({ onTabChange, onLogout, onSessionEnded, onOpenEnforcer }) {
  const watcher = useAlerts();
  const [overview, setOverview] = useState(null);
  const [media, setMedia] = useState([]);
  const [audit, setAudit] = useState([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [ov, clips, log] = await Promise.all([
        getOverview(),
        listMedia(),
        listAudit({ page: 1, limit: 3 }).catch(() => null),
      ]);
      setOverview(ov);
      setMedia(clips);
      if (log) setAudit(log.entries || []);
      setError('');
    } catch (err) {
      if (err.status === 401 && onSessionEnded) {
        onSessionEnded('Your login ended. Please log in again.');
        return;
      }
      setError(err.message);
    }
  }, [onSessionEnded]);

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

  const loading = !overview && !error;
  const caps = overview?.caps || [];
  const totalCount = caps.length;
  const normalCount = caps.filter((c) => c.status === 'normal').length;
  const attentionCount = caps.filter((c) => c.status === 'attention').length;
  const offlineCount = caps.filter((c) => c.status === 'offline').length;

  const recentAlerts = (watcher?.alerts || []).slice(0, 5);
  const clipsToday = media.filter((m) => new Date(m.recorded_at).toDateString() === new Date().toDateString());
  const uploading = media.filter((m) => m.upload_status === 'uploading').length;
  const openEnforcer = (cap) => cap.enforcer && onOpenEnforcer?.(cap.enforcer.id);

  return (
    <div className={s.page}>
      <Navbar activeTab="Overview" onTabChange={onTabChange} onLogout={onLogout} />

      <main className={s.main}>
        <div className={s.container}>
          {/* PAGE TITLE */}
          <div className={s.header}>
            <div>
              <h1 className={s.title}>Enforcer Overview</h1>
              <p className={s.subtitle}>
                Monitor enforcer safety, location, and device connectivity.
              </p>
            </div>
          </div>

          {/* ERROR BANNER */}
          {error && (
            <div role="alert" className={s.errorBanner}>
              <span className={s.errorText}>
                <Icon icon="lucide:circle-alert" width="18" /> {error}
              </span>
              <button type="button" className={s.retryButton} onClick={load}>
                Try again
              </button>
            </div>
          )}

          {/* 4 SUMMARY KPI CARDS */}
          <section className={s.kpiGrid} aria-label="Enforcer Status Summary">
            <div className={s.kpiCard}>
              <div className={s.kpiIconTotal}>
                <Icon icon="lucide:users" width="20" height="20" />
              </div>
              <div>
                <div className={s.kpiLabel}>Total enforcers</div>
                <div className={s.kpiValue}>{loading ? '—' : totalCount}</div>
                <div className={s.kpiSub}>Assigned to active posts</div>
              </div>
            </div>

            <div className={s.kpiCard}>
              <div className={s.kpiIconNormal}>
                <Icon icon="lucide:check-circle-2" width="20" height="20" />
              </div>
              <div>
                <div className={s.kpiLabel}>Normal</div>
                <div className={s.kpiValue}>{loading ? '—' : normalCount}</div>
                <div className={s.kpiSub}>All sample checks in range</div>
              </div>
            </div>

            <div className={s.kpiCard}>
              <div className={s.kpiIconAttention}>
                <Icon icon="lucide:alert-triangle" width="20" height="20" />
              </div>
              <div>
                <div className={s.kpiLabel}>Requires attention</div>
                <div className={s.kpiValue}>{loading ? '—' : attentionCount}</div>
                <div className={s.kpiSub}>Review warning</div>
              </div>
            </div>

            <div className={s.kpiCard}>
              <div className={s.kpiIconOffline}>
                <Icon icon="lucide:wifi-off" width="20" height="20" />
              </div>
              <div>
                <div className={s.kpiLabel}>Offline</div>
                <div className={s.kpiValue}>{loading ? '—' : offlineCount}</div>
                <div className={s.kpiSub}>Last known positions retained</div>
              </div>
            </div>
          </section>

          {/* ENFORCER CARDS GRID */}
          <section className={s.cardsGrid} aria-label="Enforcer Cards">
            {loading && [1, 2, 3].map((n) => <SkeletonCard key={n} />)}

            {overview && caps.length === 0 && (
              <div className={s.emptyCard}>
                <span className={s.emptyIcon}>
                  <Icon icon="mdi:hard-hat" width="24" />
                </span>
                <strong className="text-slate-800">No caps registered yet</strong>
                <p className="mt-1">Enforcer cards will appear here once caps are assigned.</p>
              </div>
            )}

            {caps.map((cap, idx) => (
              <EnforcerCard
                key={cap.capCode}
                cap={cap}
                index={idx}
                onOpen={() => openEnforcer(cap)}
              />
            ))}
          </section>

          {/* LIVE MAP + DEPLOYED POSTS */}
          <section className={s.liveSection}>
            <div className={s.liveLeft}>
              <div className={s.liveTitleWrap}>
                <h2 className={s.heading}>Live Map</h2>
                <p className={s.caption}>Real-time positions along Camarin Road</p>
              </div>
              <div className={s.liveMap}>
                <CapsMap caps={caps} />
              </div>
            </div>

            <aside className={s.postsAside}>
              <h3 className={s.postsTitle}>Deployed posts</h3>
              <p className={s.postsNote}>
                Markers update as caps report GPS. Offline caps hold their last known position.
              </p>
              {caps.map((cap) => {
                const tone = STATUS[cap.status] || STATUS.offline;
                return (
                  <button
                    key={cap.capCode}
                    type="button"
                    className={s.postBtn}
                    onClick={() => openEnforcer(cap)}
                    disabled={!cap.enforcer}
                  >
                    <span className={s.postDot} style={{ background: tone.dotColor }} />
                    <span className={s.postText}>
                      <b className={s.postName}>{cap.enforcer ? cap.enforcer.fullName : cap.capCode}</b>
                      <small className={s.postSector}>{cap.enforcer?.sector || 'No sector yet'}</small>
                    </span>
                    <span className={s.postTime}>{cap.lastSyncAt ? formatTime(cap.lastSyncAt) : '—'}</span>
                  </button>
                );
              })}
            </aside>
          </section>

          {/* RECENT ALERTS, MEDIA QUEUE, LATEST ADMIN ACTIONS */}
          <section className={s.panelsGrid}>
            <div className={s.panel}>
              <div className={s.panelHead}>
                <h3 className={s.panelHeadTitle}>Recent Alerts</h3>
                <button type="button" className={s.panelHeadBtn} onClick={() => onTabChange?.('Alerts')}>
                  View all
                </button>
              </div>
              {recentAlerts.length === 0 && <div className={s.panelEmpty}>No alerts yet.</div>}
              {recentAlerts.map((a) => (
                <div key={a.id} className={s.alertRow}>
                  <span className={a.status === 'new' ? s.alertDotNew : s.alertDot} />
                  <div className={s.alertMain}>
                    <b className={s.alertTitle}>
                      {a.capCode || '—'} · {a.enforcer?.fullName || 'Unknown'}
                    </b>
                    <span className={s.alertDetail}>
                      {a.title}
                      {a.detail ? ` — ${a.detail}` : ''}
                    </span>
                  </div>
                  <div className={s.alertSide}>
                    <span className={s.alertTime}>{formatDayClock(a.occurredAt)}</span>
                    {a.status === 'new' ? (
                      <em className={s.alertPending}>Pending ack</em>
                    ) : (
                      <em className={s.alertStatus}>
                        {a.acknowledgedBy ? `Ack · ${a.acknowledgedBy}` : 'Resolved'}
                      </em>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className={s.sideCol}>
              <div className={s.panel}>
                <div className={s.panelHead}>
                  <h3 className={s.panelHeadTitle}>
                    <img src={ICON.mediaImage} alt="" width="22" height="22" /> Media queue
                  </h3>
                </div>
                <div className={s.panelBody}>
                  <p className={s.muted}>clips recorded today</p>
                  <div className={s.bigNumber}>{clipsToday.length}</div>
                  {uploading > 0 && (
                    <div className={s.noticeBox}>
                      <img src={ICON.cloudOff} alt="" width="16" height="16" className={s.noticeIcon} />
                      <div>
                        <b className="block">{uploading} awaiting upload</b>
                        <span>— still sending from the phone. They appear in Camera when done.</span>
                      </div>
                    </div>
                  )}
                  <button type="button" className={s.outlineBtn} onClick={() => onTabChange?.('Camera')}>
                    Open media review <img src={ICON.arrowRightSmall} alt="" width="14" height="14" />
                  </button>
                </div>
              </div>

              <div className={s.panel}>
                <div className={s.panelHead}>
                  <h3 className={s.panelHeadTitle}>
                    <img src={ICON.protect} alt="" width="22" height="22" /> Latest admin actions
                  </h3>
                </div>
                <div className={s.panelBody}>
                  {audit.length === 0 && <p className="m-0 text-xs text-slate-500">Nothing recorded yet.</p>}
                  <ul className={s.actionsList}>
                    {audit.map((e) => (
                      <li key={e.id} className={s.actionItem}>
                        <b className={s.actionTitle}>{typeLabel(e.type)}</b>
                        <span className={s.actionMeta}>
                          {e.actor.name} · <span className="font-mono">{formatDayClock(e.occurredAt)}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <button type="button" className={s.textLink} onClick={() => onTabChange?.('Activity Log')}>
                    Full audit log <img src={ICON.arrowRightDark} alt="" width="14" height="14" />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}