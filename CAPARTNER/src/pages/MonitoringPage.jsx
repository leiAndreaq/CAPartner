import { useState, useEffect } from 'react';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import VitalsPanel from '../components/VitalsPanel';
import ConfirmDialog from '../components/ConfirmDialog';
import {
  assignCap,
  listEnforcers,
  createEnforcer,
  deleteEnforcer,
  forceLogoutEnforcer,
  resendEnforcerLogin,
  unlockEnforcer,
  listSectors,
  listCaps,
} from '../api';
import { monitoringStyles as s } from './MonitoringPage.style';

const EMPTY_FORM = {
  fullName: '',
  email: '',
  badgeNo: '',
  contactNo: '',
  sectorId: '',
  capCode: '',
};

function getInitials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  if (parts.length >= 3) return `${parts[0][0]}${parts[1][0]}${parts[2][0]}`.toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

// TURN ONE ENFORCER FROM THE BACKEND INTO ONE ROW OF THE TABLE.
function toRow(enforcer, index) {
  const no = index + 1;
  return {
    id: enforcer.id,
    no,
    capId: enforcer.capCode || '—',
    filterTag: `Enforcer ${String(no).padStart(2, '0')}`,
    fullName: enforcer.fullName,
    email: enforcer.email,
    badgeNo: enforcer.badgeNo || '—',
    location: enforcer.sector || '—',
    isLocked: enforcer.isLocked,
    hasSetPassword: enforcer.hasSetPassword,
    tempPasswordExpired: enforcer.tempPasswordExpired,
    phoneRegistered: enforcer.phoneRegistered,
  };
}

export default function MonitoringPage({ onTabChange, onLogout, onSessionEnded, focusEnforcerId }) {
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // REAL ENFORCERS, SECTORS AND CAPS FROM THE BACKEND
  const [enforcers, setEnforcers] = useState([]);
  const [maxEnforcers, setMaxEnforcers] = useState(3);
  const [sectors, setSectors] = useState([]);
  const [caps, setCaps] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [notice, setNotice] = useState(null);
  const [busyAction, setBusyAction] = useState('');

  // NEW ENFORCER FORM STATE
  const [newEnforcer, setNewEnforcer] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);

  const handleApiError = (err, showError) => {
    if (err.status === 401 && onSessionEnded) {
      onSessionEnded('Your login ended. Please log in again.');
      return;
    }
    showError(err.message);
  };

  const fetchAll = () => Promise.all([listEnforcers(), listSectors(), listCaps()]);

  const applyData = ([enforcerData, sectorData, capData]) => {
    setEnforcers(enforcerData.enforcers.map(toRow));
    setMaxEnforcers(enforcerData.maxEnforcers);
    setSectors(sectorData.sectors);
    setCaps(capData.caps);
  };

  const showLoadError = (err) => handleApiError(err, (text) => setNotice({ type: 'error', text }));

  const loadData = async () => {
    setIsRefreshing(true);
    try {
      applyData(await fetchAll());
    } catch (err) {
      showLoadError(err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetchAll()
      .then((data) => {
        if (cancelled) return;
        applyData(data);
        const index = data[0].enforcers.findIndex((e) => e.id === focusEnforcerId);
        if (index >= 0) setActiveFilter(toRow(data[0].enforcers[index], index).filterTag);
      })
      .catch((err) => {
        if (!cancelled) showLoadError(err);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filterTabs = ['All', ...enforcers.map((item) => item.filterTag)];
  const selectedEnforcerData = enforcers.find((item) => item.filterTag === activeFilter);
  const currentFilter = selectedEnforcerData ? activeFilter : 'All';

  const query = searchQuery.trim().toLowerCase();
  const visibleEnforcers = enforcers.filter((item) => {
    if (!query) return true;
    return (
      item.fullName.toLowerCase().includes(query) ||
      item.badgeNo.toLowerCase().includes(query) ||
      item.capId.toLowerCase().includes(query) ||
      item.location.toLowerCase().includes(query) ||
      item.email.toLowerCase().includes(query)
    );
  });

  const isFull = enforcers.length >= maxEnforcers;

  // DELETE HANDLER
  const handleDelete = (item) => setConfirm({ kind: 'delete', item });

  const performDelete = async (item) => {
    setBusyAction(`delete-${item.id}`);
    try {
      const result = await deleteEnforcer(item.id);
      setNotice({ type: 'success', text: result.message });
      setActiveFilter('All');
      await loadData();
    } catch (err) {
      handleApiError(err, (text) => setNotice({ type: 'error', text }));
    } finally {
      setBusyAction('');
    }
  };

  // FORCE LOGOUT / RESEND LOGIN / UNLOCK
  const runAction = async (item, action) => {
    const actions = {
      forceLogout: {
        call: forceLogoutEnforcer,
        confirm: `Force logout ${item.fullName}?\n\nTheir phone is logged out now. Next login needs password + email code.`,
      },
      resend: {
        call: resendEnforcerLogin,
        confirm: `Send ${item.fullName} a NEW temporary password?\n\nTheir current password stops working and their phone is logged out.`,
      },
      unlock: { call: unlockEnforcer, confirm: null },
    };
    const chosen = actions[action];
    if (chosen.confirm && !window.confirm(chosen.confirm)) return;
    setBusyAction(`${action}-${item.id}`);
    try {
      const result = await chosen.call(item.id);
      setNotice({ type: 'success', text: result.message });
      await loadData();
    } catch (err) {
      handleApiError(err, (text) => setNotice({ type: 'error', text }));
    } finally {
      setBusyAction('');
    }
  };

  // ASSIGN OR REMOVE CAP
  const handleAssignCap = async (item, capCode) => {
    const sure = window.confirm(
      capCode
        ? `Assign ${capCode} to ${item.fullName}?\n\nTheir phone will show ${capCode} and send readings under it.`
        : `Remove ${item.capId} from ${item.fullName}?\n\nTheir phone cannot send readings until a cap is assigned again.`
    );
    if (!sure) return;
    setBusyAction(`cap-${item.id}`);
    try {
      const result = await assignCap(item.id, capCode || null);
      setNotice({ type: 'success', text: result.message });
      await loadData();
    } catch (err) {
      handleApiError(err, (text) => setNotice({ type: 'error', text }));
    } finally {
      setBusyAction('');
    }
  };

  const handleClearForm = () => {
    setNewEnforcer(EMPTY_FORM);
    setFormError('');
  };

  const openAddModal = () => {
    handleClearForm();
    setIsAddModalOpen(true);
  };

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newEnforcer.fullName.trim() || !newEnforcer.email.trim()) {
      setFormError('Full name and email are required.');
      return;
    }
    if (!newEnforcer.sectorId) {
      setFormError('Please select a sector.');
      return;
    }

    setFormError('');
    setConfirm({ kind: 'add' });
  };

  const performAdd = async () => {
    setIsSaving(true);
    try {
      const result = await createEnforcer({
        fullName: newEnforcer.fullName.trim(),
        email: newEnforcer.email.trim(),
        sectorId: Number(newEnforcer.sectorId),
        badgeNo: newEnforcer.badgeNo.trim(),
        contactNo: newEnforcer.contactNo.trim(),
        capCode: newEnforcer.capCode,
      });
      setNotice({ type: result.emailSent ? 'success' : 'error', text: result.message });
      handleClearForm();
      setIsAddModalOpen(false);
      await loadData();
    } catch (err) {
      handleApiError(err, setFormError);
    } finally {
      setIsSaving(false);
    }
  };

  const confirmCopy = {
    delete: {
      title: 'Do you want to DELETE?',
      text: confirm?.item
        ? `Are you sure you want to delete this account? ${confirm.item.fullName} will be logged out and can no longer log in. Their history is kept, and ${confirm.item.capId} becomes free.`
        : '',
      yes: 'Delete',
      no: 'Cancel',
    },
    add: { title: 'Are you sure?', text: 'Are you sure you want to ADD this account?', yes: 'ADD', no: 'CANCEL' },
    clear: { title: 'Are you sure?', text: 'Are you sure you want to CLEAR the form?', yes: 'CLEAR', no: 'CANCEL' },
  };

  const runConfirm = () => {
    const chosen = confirm;
    setConfirm(null);
    if (chosen.kind === 'delete') performDelete(chosen.item);
    if (chosen.kind === 'add') performAdd();
    if (chosen.kind === 'clear') handleClearForm();
  };

  return (
    <div className={s.page}>
      <Navbar activeTab="Monitoring" onTabChange={onTabChange} onLogout={onLogout} />

      <main className={s.main}>
        <div className={s.container}>
          {/* PAGE HEADER */}
          <div className={s.header}>
            <div>
              <h1 className={s.title}>Enforcer Monitoring</h1>
              <p className={s.subtitle}>Search, filter, and review each enforcer record.</p>
              <div className={s.summaryRow}>
                <span>
                  <b className={s.summaryStrong}>{enforcers.length}</b> of {maxEnforcers} enforcer accounts
                </span>
                <span>
                  <b className={s.summaryStrong}>{enforcers.filter((e) => e.phoneRegistered).length}</b> signed in on a phone
                </span>
                {enforcers.some((e) => e.isLocked) && (
                  <span className={s.summaryBad}>
                    <b>{enforcers.filter((e) => e.isLocked).length}</b> locked
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={openAddModal}
              disabled={isFull}
              title={isFull ? `Only ${maxEnforcers} enforcer accounts are allowed. Delete one first.` : ''}
              className={s.addBtn}
            >
              <Icon icon="lucide:user-plus" width="17" height="17" />
              <span>
                Add Enforcer ({enforcers.length}/{maxEnforcers})
              </span>
            </button>
          </div>

          {/* STATUS / ERROR NOTICE */}
          {notice && (
            <div
              role={notice.type === 'error' ? 'alert' : 'status'}
              className={`${s.noticeBase} ${notice.type === 'error' ? s.noticeError : s.noticeSuccess}`}
            >
              <span className={s.noticeText}>
                <Icon
                  icon={notice.type === 'error' ? 'mdi:alert-circle' : 'mdi:check-circle'}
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

          {/* CONDITION 1: 'All' SELECTED -> CARD SHELL WITH TABS, SEARCH & TABLE */}
          {currentFilter === 'All' ? (
            <div className={s.cardShell}>
              {/* UNDERLINED FILTER TABS */}
              <div className={s.tabsBar} role="tablist" aria-label="Enforcer Filter Tabs">
                {filterTabs.map((tab) => {
                  const isActive = currentFilter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveFilter(tab)}
                      className={`${s.tabBtnBase} ${isActive ? s.tabBtnActive : s.tabBtnInactive}`}
                    >
                      <span>{tab === 'All' ? 'All Enforcers' : tab}</span>
                      {tab === 'All' && (
                        <span
                          className={`${s.tabCountBase} ${
                            isActive ? s.tabCountActive : s.tabCountInactive
                          }`}
                        >
                          {enforcers.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* SEARCH BAR + REFRESH DATA BUTTON */}
              <div className={s.toolbar}>
                <div className={s.searchWrap}>
                  <Icon icon="lucide:search" width="16" height="16" className={s.searchIcon} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, badge, CAP ID, or post..."
                    className={s.searchInput}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className={s.searchClear}
                    >
                      <Icon icon="lucide:x" width="14" height="14" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={loadData}
                  disabled={isRefreshing || isLoading}
                  className={s.refreshBtn}
                >
                  <Icon
                    icon="lucide:refresh-cw"
                    width="15"
                    height="15"
                    className={isRefreshing ? 'animate-spin' : ''}
                  />
                  <span>{isRefreshing ? 'Refreshing...' : 'Refresh data'}</span>
                </button>
              </div>

              {/* ENFORCER TABLE */}
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead>
                    <tr className={s.theadRow}>
                      <th className={s.th}>NAME</th>
                      <th className={s.th}>BADGE NUMBER</th>
                      <th className={s.th}>STATUS</th>
                      <th className={s.th}>ASSIGNED CAP</th>
                      <th className={s.th}>DEPLOYMENT POST</th>
                      <th className={s.thRight}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleEnforcers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className={s.emptyCell}>
                          {isLoading
                            ? 'Loading enforcers...'
                            : query
                            ? `No enforcers match "${searchQuery}".`
                            : 'No enforcers yet. Click "+ Add Enforcer" to create one.'}
                        </td>
                      </tr>
                    ) : (
                      visibleEnforcers.map((item) => {
                        const tone = item.isLocked
                          ? 'red'
                          : item.phoneRegistered
                          ? 'green'
                          : item.hasSetPassword
                          ? 'grey'
                          : 'amber';

                        const statusLabel = item.isLocked
                          ? 'Locked'
                          : item.phoneRegistered
                          ? 'Signed in'
                          : item.hasSetPassword
                          ? 'Signed out'
                          : 'Invite sent';

                        return (
                          <tr key={item.id} className={s.tr}>
                            {/* NAME + AVATAR + EMAIL */}
                            <td className={s.td}>
                              <div className={s.nameCell}>
                                <span className={s.avatarTone[tone]} aria-hidden="true">
                                  {getInitials(item.fullName)}
                                </span>
                                <div className="min-w-0">
                                  <div className={s.enforcerName}>{item.fullName}</div>
                                  <div className={s.enforcerEmail} title={item.email}>
                                    {item.email}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* BADGE NUMBER */}
                            <td className={s.td}>
                              <span className={s.badgeText}>{item.badgeNo}</span>
                            </td>

                            {/* STATUS PILL */}
                            <td className={s.td}>
                              <span className={`${s.statusPillBase} ${s.statusTone[tone]}`}>
                                <span className={s.statusDot} />
                                <span>{statusLabel}</span>
                              </span>
                            </td>

                            {/* ASSIGNED CAP */}
                            <td className={s.td}>
                              <div className={s.locEyebrow}>SMART CAP</div>
                              <div className={s.locText}>{item.capId}</div>
                            </td>

                            {/* DEPLOYMENT POST */}
                            <td className={s.td}>
                              <div className={s.postText}>{item.location}</div>
                              <div className={s.capSubText}>Enforcer #{item.no}</div>
                            </td>

                            {/* ACTIONS */}
                            <td className={s.td}>
                              <div className={s.actionsCell}>
                                <button
                                  type="button"
                                  className={s.viewBtn}
                                  onClick={() => setActiveFilter(item.filterTag)}
                                >
                                  <Icon icon="lucide:eye" width="14" height="14" />
                                  <span>View</span>
                                </button>
                                <button
                                  type="button"
                                  className={s.deleteBtn}
                                  onClick={() => handleDelete(item)}
                                  disabled={busyAction === `delete-${item.id}`}
                                >
                                  <Icon icon="lucide:trash-2" width="14" height="14" />
                                  <span>{busyAction === `delete-${item.id}` ? '...' : 'Delete'}</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* CONDITION 2: INDIVIDUAL ENFORCER MONITORING DASHBOARD */
            <div className={s.detailWrap}>
              {/* BACK TO ALL ENFORCERS BAR */}
              <div className={s.backBar}>
                <button
                  type="button"
                  onClick={() => setActiveFilter('All')}
                  className={s.backBtn}
                >
                  <Icon icon="lucide:arrow-left" width="15" height="15" />
                  <span>Back to All Enforcers</span>
                </button>

                <div className="flex items-center gap-2 overflow-x-auto">
                  {enforcers.map((tabItem) => (
                    <button
                      key={tabItem.id}
                      type="button"
                      onClick={() => setActiveFilter(tabItem.filterTag)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer border ${
                        currentFilter === tabItem.filterTag
                          ? 'border-[#053319] bg-[#053319] text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {tabItem.filterTag}
                    </button>
                  ))}
                </div>
              </div>

              {/* VITALS, UNIT STATUS AND LOCATION */}
              <VitalsPanel
                key={selectedEnforcerData.id}
                enforcerId={selectedEnforcerData.id}
                onSessionEnded={onSessionEnded}
                onTabChange={onTabChange}
              />

              {/* ACCOUNT & ADMIN ACTIONS CARD */}
              <div className={s.detailCard}>
                <h3 className={s.detailCardTitle}>Account</h3>
                <p className={s.detailCardSub}>
                  {selectedEnforcerData.fullName} · {selectedEnforcerData.email}
                </p>

                <div className={s.factsGrid}>
                  <div className={s.factItem}>
                    <span className={s.factLabel}>First login</span>
                    <b className={selectedEnforcerData.tempPasswordExpired ? s.factBad : s.factValue}>
                      {selectedEnforcerData.hasSetPassword
                        ? 'Done (own password set)'
                        : selectedEnforcerData.tempPasswordExpired
                        ? 'Temporary password expired: use Resend login'
                        : 'Waiting (temporary password sent)'}
                    </b>
                  </div>

                  <div className={s.factItem}>
                    <span className={s.factLabel}>Phone</span>
                    <b className={s.factValue}>
                      {selectedEnforcerData.phoneRegistered
                        ? 'Logged in on a registered phone'
                        : 'Not logged in'}
                    </b>
                  </div>

                  <div className={s.factItem}>
                    <span className={s.factLabel}>Account</span>
                    <span
                      className={`${s.statusPillBase} ${
                        selectedEnforcerData.isLocked ? s.statusTone.red : s.statusTone.green
                      }`}
                    >
                      <span className={s.statusDot} />
                      <span>
                        {selectedEnforcerData.isLocked ? 'Locked (3 wrong passwords)' : 'Active'}
                      </span>
                    </span>
                  </div>

                  <div className={s.factItem}>
                    <label htmlFor="assign-cap" className={s.factLabel}>
                      Smart Cap
                    </label>
                    <select
                      id="assign-cap"
                      className={s.selectSmall}
                      value={selectedEnforcerData.capId === '—' ? '' : selectedEnforcerData.capId}
                      disabled={busyAction !== ''}
                      onChange={(e) => handleAssignCap(selectedEnforcerData, e.target.value)}
                    >
                      <option value="">No cap</option>
                      {caps.map((c) => {
                        const takenByOther = c.assignedTo && c.capCode !== selectedEnforcerData.capId;
                        return (
                          <option key={c.capCode} value={c.capCode} disabled={Boolean(takenByOther)}>
                            {takenByOther ? `${c.capCode} (${c.assignedTo})` : c.capCode}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                <div className={s.actionBtnsRow}>
                  {[
                    {
                      action: 'forceLogout',
                      label: 'Force logout',
                      icon: 'lucide:log-out',
                      show: selectedEnforcerData.phoneRegistered,
                    },
                    { action: 'resend', label: 'Resend login', icon: 'lucide:mail', show: true },
                    {
                      action: 'unlock',
                      label: 'Unlock',
                      icon: 'lucide:unlock',
                      show: selectedEnforcerData.isLocked,
                    },
                  ]
                    .filter((b) => b.show)
                    .map((b) => (
                      <button
                        key={b.action}
                        type="button"
                        className={s.actionBtn}
                        onClick={() => runAction(selectedEnforcerData, b.action)}
                        disabled={busyAction !== ''}
                      >
                        <Icon icon={b.icon} width="15" height="15" />
                        <span>
                          {busyAction === `${b.action}-${selectedEnforcerData.id}`
                            ? 'Please wait...'
                            : b.label}
                        </span>
                      </button>
                    ))}

                  <button
                    type="button"
                    className={s.actionBtnDanger}
                    onClick={() => handleDelete(selectedEnforcerData)}
                    disabled={busyAction !== ''}
                  >
                    <Icon icon="lucide:trash-2" width="15" height="15" />
                    <span>Delete account</span>
                  </button>
                </div>
              </div>

              {/* CONNECTION HISTORY CARD */}
              <div className={s.detailCard}>
                <h3 className={s.detailCardTitle}>Connection history</h3>
                <p className={s.detailCardSub}>
                  Internet / LoRa switch events for {selectedEnforcerData.capId}
                </p>
                <p className={s.mutedText}>
                  No connection events yet. They appear here once the cap is paired and starts sending.
                </p>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ADD NEW ENFORCER MODAL */}
      {isAddModalOpen && (
        <div className={s.backdrop} onClick={() => setIsAddModalOpen(false)}>
          <div
            className={s.modal}
            role="dialog"
            aria-labelledby="add-enforcer-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={s.modalHead}>
              <button
                type="button"
                className={s.modalCloseBtn}
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Close"
              >
                <Icon icon="lucide:x" width="18" height="18" />
              </button>
              <h2 id="add-enforcer-title" className={s.modalTitle}>
                Add New Enforcer
              </h2>
              <p className={s.modalSub}>
                Enter the enforcer's information and assign a Smart Cap.
              </p>
            </div>

            <form onSubmit={handleAddSubmit} noValidate className={s.form}>
              <h3 className={s.formSectionTitle}>Personal Information</h3>

              {formError && (
                <div role="alert" className={s.formError}>
                  <Icon icon="mdi:alert-circle" width="16" height="16" className="shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label htmlFor="enf-name" className={s.label}>
                  Full Name
                </label>
                <input
                  id="enf-name"
                  type="text"
                  placeholder="Enter Last Name, First Name and Middle Initial"
                  value={newEnforcer.fullName}
                  onChange={(e) => setNewEnforcer({ ...newEnforcer, fullName: e.target.value })}
                  className={s.input}
                  required
                />
              </div>

              <div>
                <label htmlFor="enf-email" className={s.label}>
                  Email Address
                </label>
                <input
                  id="enf-email"
                  type="email"
                  placeholder="Enter email address"
                  value={newEnforcer.email}
                  onChange={(e) => setNewEnforcer({ ...newEnforcer, email: e.target.value })}
                  className={s.input}
                  required
                />
              </div>

              <div className={s.formPair}>
                <div>
                  <label htmlFor="enf-badge" className={s.label}>
                    Badge Number
                  </label>
                  <input
                    id="enf-badge"
                    type="text"
                    placeholder="e.g. ENF-2401"
                    value={newEnforcer.badgeNo}
                    onChange={(e) => setNewEnforcer({ ...newEnforcer, badgeNo: e.target.value })}
                    className={s.input}
                  />
                </div>

                <div>
                  <label htmlFor="enf-contact" className={s.label}>
                    Contact Number (Optional)
                  </label>
                  <input
                    id="enf-contact"
                    type="tel"
                    placeholder="Enter mobile number"
                    value={newEnforcer.contactNo}
                    onChange={(e) => setNewEnforcer({ ...newEnforcer, contactNo: e.target.value })}
                    className={s.input}
                  />
                </div>
              </div>

              <div className={s.formPair}>
                <div>
                  <label htmlFor="enf-sector" className={s.label}>
                    Assigned Sector
                  </label>
                  <select
                    id="enf-sector"
                    value={newEnforcer.sectorId}
                    onChange={(e) => setNewEnforcer({ ...newEnforcer, sectorId: e.target.value })}
                    className={s.select}
                  >
                    <option value="">Select sector</option>
                    {sectors.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="enf-cap" className={s.label}>
                    Smart Cap
                  </label>
                  <select
                    id="enf-cap"
                    value={newEnforcer.capCode}
                    onChange={(e) => setNewEnforcer({ ...newEnforcer, capCode: e.target.value })}
                    className={s.select}
                  >
                    <option value="">No cap yet</option>
                    {caps.map((c) => (
                      <option key={c.capCode} value={c.capCode} disabled={!!c.assignedTo}>
                        {c.assignedTo ? `${c.capCode} (taken)` : c.capCode}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className={s.formButtons}>
                <button
                  type="button"
                  className={s.clearBtn}
                  onClick={() => setConfirm({ kind: 'clear' })}
                >
                  Clear
                </button>
                <button type="submit" className={s.submitBtn} disabled={isSaving}>
                  {isSaving ? 'Adding...' : 'Add Enforcer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRMATION DIALOG */}
      {confirm && (
        <ConfirmDialog
          title={confirmCopy[confirm.kind].title}
          text={confirmCopy[confirm.kind].text}
          yesLabel={confirmCopy[confirm.kind].yes}
          noLabel={confirmCopy[confirm.kind].no}
          onYes={runConfirm}
          onNo={() => setConfirm(null)}
        />
      )}
    </div>
  );
}