import { useCallback, useEffect, useState } from 'react';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import { listAudit } from '../api';
import { activityPageStyles as s } from './ActivityPage.style';

const PAGE_SIZE = 6; // 6 rows per page, then the next page

// "enforcer_force_logout" -> "Enforcer force logout"
function typeLabel(type) {
  const text = type.replace(/_/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Formats timestamp as "Today, 10:46 AM", "Yesterday, 4:31 PM", or "Sep 11, 2026, 2:15 PM"
function formatDateAndTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const timePart = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  if (date.toDateString() === today.toDateString()) return `Today, ${timePart}`;
  if (date.toDateString() === yesterday.toDateString()) return `Yesterday, ${timePart}`;

  const datePart = date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  return `${datePart}, ${timePart}`;
}

function toLocalIsoDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// ACTIVITY PAGE: the audit log (who did what), grouped and styled as a structured table.
export default function ActivityPage({ onTabChange, onLogout, onSessionEnded }) {
  const [type, setType] = useState('');
  const [personFilter, setPersonFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [sortOrder, setSortOrder] = useState('newest');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await listAudit({ type, page, limit: PAGE_SIZE }));
      setError('');
    } catch (err) {
      if (err.status === 401 && onSessionEnded) {
        onSessionEnded('Your login ended. Please log in again.');
        return;
      }
      setError(err.message);
    }
  }, [type, page, onSessionEnded]);

  // Load now, then refresh by itself every 5 seconds
  useEffect(() => {
    const first = setTimeout(load, 0);
    const timer = setInterval(load, 5000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);

  const pages = data?.pages || 1;
  const rawEntries = data?.entries || [];

  // Unique personnel / targets on the current page for the dropdown
  const personnelOptions = [
    ...new Set(
      rawEntries
        .flatMap((e) => [e.actor?.name, e.target])
        .filter(Boolean)
    ),
  ].sort();

  const needle = search.trim().toLowerCase();
  const entries = rawEntries
    .filter((e) => {
      if (personFilter && e.actor?.name !== personFilter && e.target !== personFilter) return false;
      if (dateFilter && toLocalIsoDate(e.occurredAt) !== dateFilter) return false;
      if (
        needle &&
        !`${typeLabel(e.type)} ${e.description} ${e.actor?.name || ''} ${e.target || ''}`
          .toLowerCase()
          .includes(needle)
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const diff = new Date(b.occurredAt) - new Date(a.occurredAt);
      return sortOrder === 'newest' ? diff : -diff;
    });

  const firstNumber = data && data.total > 0 ? (page - 1) * PAGE_SIZE + 1 : 0;
  const lastNumber = data ? Math.min(page * PAGE_SIZE, data.total) : 0;

  // Client-side CSV export of currently visible activity entries
  const handleExportCsv = () => {
    if (entries.length === 0) return;
    const header = ['Date and Time', 'Event Type', 'Description', 'Related Enforcer or Device', 'Performed By'];
    const rows = entries.map((e) => [
      formatDateAndTime(e.occurredAt),
      typeLabel(e.type),
      e.description || '',
      e.target || e.actor?.name || '',
      `${e.actor?.name || ''} (${e.actor?.kind || ''})`,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `activity-log-page-${page}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  };

  return (
    <div className={s.page}>
      <Navbar activeTab="Activity Log" onTabChange={onTabChange} onLogout={onLogout} />

      <main className={s.main}>
        <div className={s.container}>
          {/* PAGE HEADER */}
          <div className={s.header}>
            <div>
              <h1 className={s.title}>Activity Log</h1>
              <p className={s.subtitle}>
                Historical records of system events, alerts, and personnel activities.
              </p>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={entries.length === 0}
              className={s.exportBtn}
            >
              <Icon icon="lucide:download" width="16" height="16" />
              <span>Export Activity Log</span>
            </button>
          </div>

          {error && (
            <div role="alert" className={s.errorBanner}>
              <Icon icon="lucide:circle-alert" width="18" height="18" />
              <span>{error}</span>
            </div>
          )}

          {/* STANDALONE SEARCH BAR */}
          <div className={s.searchRow}>
            <div className={s.searchWrap}>
              <Icon icon="lucide:search" width="16" height="16" className={s.searchIcon} />
              <input
                type="text"
                placeholder="Search activity records..."
                aria-label="Search activity records"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className={s.searchInput}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className={s.searchClear}
                >
                  <Icon icon="lucide:x" width="14" height="14" />
                </button>
              )}
            </div>
          </div>

          {/* 4-COLUMN FILTER CARD */}
          <section className={s.filterCard} aria-label="Activity filters">
            <div className={s.filterGroup}>
              <label htmlFor="act-event-type" className={s.filterLabel}>
                EVENT TYPE
              </label>
              <select
                id="act-event-type"
                value={type}
                onChange={(e) => {
                  setType(e.target.value);
                  setPage(1);
                }}
                className={s.filterControl}
              >
                <option value="">All events</option>
                {(data?.types || []).map((t) => (
                  <option key={t} value={t}>
                    {typeLabel(t)}
                  </option>
                ))}
              </select>
            </div>

            <div className={s.filterGroup}>
              <label htmlFor="act-personnel" className={s.filterLabel}>
                ENFORCER / DEVICE
              </label>
              <select
                id="act-personnel"
                value={personFilter}
                onChange={(e) => setPersonFilter(e.target.value)}
                className={s.filterControl}
              >
                <option value="">All personnel</option>
                {personnelOptions.map((person) => (
                  <option key={person} value={person}>
                    {person}
                  </option>
                ))}
              </select>
            </div>

            <div className={s.filterGroup}>
              <label htmlFor="act-date" className={s.filterLabel}>
                DATE
              </label>
              <input
                id="act-date"
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className={s.filterControl}
              />
            </div>

            <div className={s.filterGroup}>
              <label htmlFor="act-sort" className={s.filterLabel}>
                SORT
              </label>
              <select
                id="act-sort"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className={s.filterControl}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </div>
          </section>

          {/* ACTIVITY LOG TABLE */}
          <section className={s.tableCard} aria-label="Activity log entries">
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr className={s.theadRow}>
                    <th className={s.th}>DATE AND TIME</th>
                    <th className={s.th}>EVENT TYPE</th>
                    <th className={s.th}>DESCRIPTION</th>
                    <th className={s.th}>RELATED ENFORCER OR DEVICE</th>
                    <th className={s.th}>PERFORMED BY</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.length === 0 ? (
                    <tr>
                      <td colSpan={5} className={s.emptyCell}>
                        {!data
                          ? 'Loading activity records...'
                          : needle || personFilter || dateFilter
                          ? 'No entries on this page match your filters.'
                          : 'No activity entries yet.'}
                      </td>
                    </tr>
                  ) : (
                    entries.map((e) => (
                      <tr key={e.id} className={s.tr}>
                        <td className={s.td}>
                          <span className={s.timeText}>{formatDateAndTime(e.occurredAt)}</span>
                        </td>

                        <td className={s.td}>
                          <span className={s.eventTitle}>{typeLabel(e.type)}</span>
                        </td>

                        <td className={s.td}>
                          <span className={s.descText}>{e.description}</span>
                        </td>

                        <td className={s.td}>
                          <div className={s.relatedMain}>{e.target || e.actor?.name || '—'}</div>
                          {e.target && e.actor?.name && (
                            <div className={s.relatedSub}>via {e.actor.name}</div>
                          )}
                        </td>

                        <td className={s.td}>
                          <div className={s.actorName}>{e.actor?.name || 'System'}</div>
                          <div className={s.actorKind}>{e.actor?.kind || 'system'}</div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* PAGINATION */}
          <div className={s.paginationBar}>
            <p className="m-0">
              {data ? (
                data.total === 0 ? (
                  'No entries'
                ) : (
                  <>
                    Showing <b className={s.pagingCountBold}>{firstNumber}–{lastNumber}</b> of{' '}
                    <b className={s.pagingCountBold}>{data.total}</b>
                  </>
                )
              ) : (
                'Loading...'
              )}
            </p>

            <nav className={s.pageBtns} aria-label="Pages">
              <button
                type="button"
                className={s.pageBtn}
                disabled={page === 1}
                onClick={() => setPage(1)}
                aria-label="First page"
              >
                <Icon icon="lucide:chevrons-left" width="16" height="16" />
              </button>
              <button
                type="button"
                className={s.pageBtn}
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                aria-label="Previous page"
              >
                <Icon icon="lucide:chevron-left" width="16" height="16" />
              </button>
              <span className={s.pageBadge} aria-current="page">
                {page}
              </span>
              <button
                type="button"
                className={s.pageBtn}
                disabled={page >= pages}
                onClick={() => setPage(page + 1)}
                aria-label="Next page"
              >
                <Icon icon="lucide:chevron-right" width="16" height="16" />
              </button>
              <button
                type="button"
                className={s.pageBtn}
                disabled={page >= pages}
                onClick={() => setPage(pages)}
                aria-label="Last page"
              >
                <Icon icon="lucide:chevrons-right" width="16" height="16" />
              </button>
            </nav>
          </div>
        </div>
      </main>
    </div>
  );
}