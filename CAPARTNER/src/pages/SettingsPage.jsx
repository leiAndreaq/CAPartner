import { useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import ConfirmDialog from '../components/ConfirmDialog';
import { getSettings, saveSettings, savePreferences, loadSession } from '../api';
import { useAlerts } from '../alertsWatcher';
import { formatDateTime } from '../format';
import { settingsPageStyles as s } from './SettingsPage.style';

const logOutIcon = new URL('../assets/auth/log-out.svg', import.meta.url).href;

// The system limits, grouped as they appear on the form. The allowed ranges come from the backend
// (the same CHECK rules as database/schema.sql).
const SETTING_GROUPS = [
  {
    title: 'Vital-sign alert limits',
    note: 'The phones fetch these on their next sync and raise a health alert when a reading goes over.',
    keys: ['heart_rate_max_bpm', 'body_temp_max_c', 'low_battery_threshold_pct'],
  },
  {
    title: 'Login security',
    note: 'Applies to admins and enforcers.',
    keys: ['max_failed_logins', 'otp_valid_minutes', 'temp_password_valid_hours'],
  },
  {
    title: 'Accounts',
    note: 'Cannot be set lower than the number of active enforcers.',
    keys: ['max_enforcers'],
  },
];

const PREFERENCE_ROWS = [
  { key: 'audibleSiren', title: 'Audible SOS siren', note: 'Repeats until the SOS is acknowledged' },
  { key: 'desktopNotifications', title: 'Desktop notifications', note: 'A system notification for each new SOS' },
  { key: 'loraFallbackAlerts', title: 'LoRa fallback alerts', note: 'When a cap loses internet' },
  { key: 'lowBatteryWarnings', title: 'Low battery warnings', note: 'Below the low battery limit' },
  { key: 'gpsSync', title: 'GPS sync', note: 'Show cap positions on the map' },
];

export default function SettingsPage({ onTabChange, onLogout, onSessionEnded }) {
  const watcher = useAlerts();
  const admin = loadSession()?.admin;
  const [settings, setSettings] = useState(null);
  const [form, setForm] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleError = (err) => {
    if (err.status === 401 && onSessionEnded) {
      onSessionEnded('Your login ended. Please log in again.');
      return;
    }
    setNotice({ type: 'error', text: err.message });
  };

  const applySettings = (data) => {
    setSettings(data);
    setForm(Object.fromEntries(Object.entries(data.values).map(([k, v]) => [k, String(v)])));
    setFieldErrors({});
  };

  useEffect(() => {
    let cancelled = false;
    getSettings()
      .then((data) => !cancelled && applySettings(data))
      .catch((err) => !cancelled && handleError(err));
    watcher?.reloadPreferences();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // SAME LIMITS AS THE DATABASE, CHECKED BEFORE SENDING
  const validate = (key, text) => {
    const rule = settings.rules[key];
    const value = Number(text);
    if (text.trim() === '' || !Number.isFinite(value)) return 'Enter a number.';
    if (!rule.decimals && !Number.isInteger(value)) return 'Enter a whole number.';
    if (rule.decimals && Math.abs(Math.round(value * 10) - value * 10) > 1e-9) return 'Use at most 1 decimal.';
    if (value < rule.min || value > rule.max) return `Must be from ${rule.min} to ${rule.max}.`;
    return '';
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errors = {};
    const changes = {};
    for (const key of Object.keys(settings.rules)) {
      const problem = validate(key, form[key] ?? '');
      if (problem) errors[key] = problem;
      else if (Number(form[key]) !== settings.values[key]) changes[key] = Number(form[key]);
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      setNotice({ type: 'error', text: 'Please fix the highlighted fields.' });
      return;
    }
    if (Object.keys(changes).length === 0) {
      setNotice({ type: 'success', text: 'Nothing changed.' });
      return;
    }
    setIsSaving(true);
    try {
      const result = await saveSettings(changes);
      applySettings(result);
      setNotice({ type: 'success', text: `${result.message} The phones get the new limits on their next sync.` });
    } catch (err) {
      handleError(err);
    } finally {
      setIsSaving(false);
    }
  };

  const togglePreference = async (key) => {
    const current = watcher?.preferences;
    if (!current) return;
    const nextValue = !current[key];
    watcher.setPreferences({ ...current, [key]: nextValue });
    try {
      const result = await savePreferences({ [key]: nextValue });
      watcher.setPreferences(result);
    } catch (err) {
      watcher.setPreferences(current);
      handleError(err);
    }
  };

  const renderSwitch = (enabled, onToggle) => (
    <button
      type="button"
      className={`${s.switchBase} ${enabled ? s.switchOn : s.switchOff}`}
      onClick={onToggle}
      aria-pressed={enabled}
      aria-label={enabled ? 'Enabled' : 'Disabled'}
    >
      <span className={`${s.switchThumbBase} ${enabled ? s.switchThumbOn : s.switchThumbOff}`} />
    </button>
  );

  return (
    <div className={s.page}>
      <Navbar activeTab="Settings" onTabChange={onTabChange} onLogout={onLogout} />

      <main className={s.main}>
        <div className={s.container}>
          {/* PAGE HEADER */}
          <div className={s.header}>
            <div>
              <h1 className={s.title}>Settings</h1>
              <p className={s.subtitle}>Admin profile and notification preferences</p>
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

          {/* MAIN 2-COLUMN SETTINGS GRID */}
          <div className={s.grid}>
            {/* LEFT: SYSTEM LIMITS (app_settings) */}
            <div className={s.darkCard}>
              <div className={s.darkHead}>
                <div className={s.darkTitleWrap}>
                  <span className={s.darkIconBadge}>
                    <Icon icon="lucide:sliders-horizontal" width="20" height="20" />
                  </span>
                  <div>
                    <h2 className={s.darkTitle}>System limits</h2>
                    <p className={s.darkSub}>
                      {settings?.updatedBy
                        ? `Last changed by ${settings.updatedBy}, ${formatDateTime(settings.updatedAt)}`
                        : 'Shared by every admin.'}
                    </p>
                  </div>
                </div>
              </div>

              {!settings ? (
                <p className={s.darkLoading}>Loading...</p>
              ) : (
                <form onSubmit={handleSave} noValidate className={s.form}>
                  {SETTING_GROUPS.map((group) => (
                    <fieldset key={group.title} className={s.fieldset}>
                      <legend className={s.legend}>{group.title}</legend>
                      <p className={s.groupNote}>{group.note}</p>

                      <div className={s.fieldsGrid}>
                        {group.keys.map((key, idx) => {
                          const rule = settings.rules[key];
                          const isOddLast =
                            group.keys.length % 2 === 1 && idx === group.keys.length - 1;
                          const hasError = Boolean(fieldErrors[key]);

                          return (
                            <div
                              key={key}
                              className={`${s.fieldWrap} ${isOddLast ? s.fieldFull : ''}`}
                            >
                              <div className={s.fieldLabelRow}>
                                <label htmlFor={key} className={s.fieldLabel}>
                                  {rule.label}
                                </label>
                                <span className={s.rangeBadge}>
                                  {rule.min}–{rule.max}
                                </span>
                              </div>

                              <input
                                id={key}
                                type="number"
                                inputMode="decimal"
                                min={rule.min}
                                max={rule.max}
                                step={rule.decimals ? 0.1 : 1}
                                value={form[key] ?? ''}
                                onChange={(e) => {
                                  setForm({ ...form, [key]: e.target.value });
                                  if (fieldErrors[key]) {
                                    setFieldErrors({
                                      ...fieldErrors,
                                      [key]: validate(key, e.target.value),
                                    });
                                  }
                                }}
                                aria-invalid={hasError}
                                className={`${s.inputBase} ${
                                  hasError ? s.inputError : s.inputNormal
                                }`}
                              />

                              {fieldErrors[key] && (
                                <div className={s.fieldErrorText}>
                                  <Icon icon="lucide:alert-circle" width="13" height="13" />
                                  <span>{fieldErrors[key]}</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </fieldset>
                  ))}

                  <div className={s.saveRow}>
                    <button type="submit" disabled={isSaving} className={s.saveBtn}>
                      <Icon icon="lucide:check" width="16" height="16" />
                      <span>{isSaving ? 'Saving...' : 'Save limits'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* RIGHT: PREFERENCES, PROFILE, END SESSION */}
            <div className={s.rightStack}>
              {/* NOTIFICATIONS CARD */}
              <div className={s.whiteCard}>
                <div className={s.cardHead}>
                  <div className={s.cardHeadLeft}>
                    <span className={s.cardIconWrap}>
                      <Icon icon="lucide:bell-ring" width="17" height="17" />
                    </span>
                    <h2 className={s.cardTitle}>Notifications</h2>
                  </div>
                </div>
                <p className={s.cardSubNote}>Only for your account. Saved right away.</p>

                {!watcher?.preferences ? (
                  <p className="px-6 py-6 text-xs text-slate-400">Loading...</p>
                ) : (
                  <div className={s.prefList}>
                    {PREFERENCE_ROWS.map((row) => (
                      <div key={row.key} className={s.prefRow}>
                        <div className="min-w-0">
                          <b className={s.prefTitle}>{row.title}</b>
                          <span className={s.prefNote}>{row.note}</span>
                        </div>
                        {renderSwitch(
                          watcher.preferences[row.key],
                          () => togglePreference(row.key)
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* ADMIN PROFILE CARD */}
              <div className={s.whiteCard}>
                <div className={s.cardHead}>
                  <div className={s.cardHeadLeft}>
                    <span className={s.cardIconWrap}>
                      <Icon icon="lucide:shield-check" width="17" height="17" />
                    </span>
                    <h2 className={s.cardTitle}>Admin profile</h2>
                  </div>
                </div>
                <div className={s.profileBody}>
                  <div className={s.profileRow}>
                    <span className={s.profileLabel}>Name</span>
                    <b className={s.profileValue}>{admin?.fullName || '—'}</b>
                  </div>
                  <div className={s.profileRow}>
                    <span className={s.profileLabel}>Email</span>
                    <b className={s.profileValue}>{admin?.email || '—'}</b>
                  </div>
                </div>
              </div>

              {/* END SESSION CARD */}
              <div className={s.sessionCard}>
                <div className={s.sessionHead}>
                  <span className={s.sessionIconWrap}>
                    <Icon icon="lucide:log-out" width="17" height="17" />
                  </span>
                  <h2 className={s.sessionTitle}>End Session</h2>
                </div>
                <p className={s.sessionText}>
                  Are you sure you want to end your current admin session?
                </p>
                <button
                  type="button"
                  onClick={() => setShowLogoutModal(true)}
                  className={s.logoutBtn}
                >
                  <img src={logOutIcon} alt="" width="16" height="16" />
                  <span>Log out</span>
                </button>
                <small className={s.sessionFoot}>
                  You will need to log in again to access the admin dashboard.
                </small>
              </div>
            </div>
          </div>
        </div>
      </main>

      {showLogoutModal && (
        <ConfirmDialog
          title="Are you sure?"
          text="Are you sure you want to LOG OUT?"
          yesLabel="Log Out"
          noLabel="CANCEL"
          onYes={() => {
            setShowLogoutModal(false);
            if (onLogout) onLogout();
          }}
          onNo={() => setShowLogoutModal(false)}
        />
      )}
    </div>
  );
}