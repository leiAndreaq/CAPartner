import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '@iconify/react';
import Navbar from '../components/Navbar';
import ConfirmDialog from '../components/ConfirmDialog';
import LiveCameras from '../components/LiveCameras';
import { listMedia, listEnforcers, fetchMediaUrl, deleteMedia } from '../api';
import { formatDateTime } from '../format';
import { cameraPageStyles as s } from './CameraPage.style';

const PAGE_SIZE = 12;

function formatSize(bytes) {
  if (bytes == null) return '—';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(seconds) {
  if (seconds == null) return '—';
  return `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;
}

function formatClipDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatClipTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

// CAMERA PAGE: live views of the enforcers' phone cameras, and the video clips recorded on them.
export default function CameraPage({ onTabChange, onLogout, onSessionEnded }) {
  const clipsSectionRef = useRef(null);

  const [clips, setClips] = useState([]);
  const [enforcerRecords, setEnforcerRecords] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [newestFirst, setNewestFirst] = useState(true);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [isVideoLoading, setIsVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState('');
  const [clipToExport, setClipToExport] = useState(null);
  const [clipToDelete, setClipToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const urlRef = useRef('');

  const handleError = useCallback(
    (err, show) => {
      if (err.status === 401 && onSessionEnded) {
        onSessionEnded('Your login ended. Please log in again.');
        return;
      }
      show(err.message);
    },
    [onSessionEnded]
  );

  const load = useCallback(async () => {
    try {
      setClips(await listMedia());
      listEnforcers()
        .then((data) => setEnforcerRecords(data.enforcers || []))
        .catch(() => {});
      setError('');
    } catch (err) {
      handleError(err, setError);
    } finally {
      setIsLoading(false);
    }
  }, [handleError]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    return () => clearTimeout(first);
  }, [load]);

  // AUTO REFRESH every 1 second while visible
  const refreshing = useRef(false);
  const refreshFailed = useRef(false);
  const lastListRef = useRef('');
  const refreshClips = useCallback(async () => {
    if (refreshing.current) return;
    refreshing.current = true;
    try {
      const list = await listMedia();
      const text = JSON.stringify(list);
      if (text !== lastListRef.current) {
        lastListRef.current = text;
        setClips(list);
      }
      if (refreshFailed.current) {
        refreshFailed.current = false;
        setError('');
      }
    } catch (err) {
      refreshFailed.current = true;
      handleError(err, setError);
    } finally {
      refreshing.current = false;
    }
  }, [handleError]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) refreshClips();
    }, 1000);
    return () => clearInterval(timer);
  }, [refreshClips]);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    []
  );

  const watchForRecording = useCallback(() => {
    [4000, 10000, 20000, 40000].forEach((ms) => setTimeout(load, ms));
  }, [load]);

  const play = async (clip) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = '';
    setVideoUrl('');
    setSelected(clip);
    setVideoError('');
    if (clip.upload_status !== 'uploaded') {
      setVideoError('This clip has not finished uploading from the phone.');
      return;
    }
    setIsVideoLoading(true);
    try {
      const url = await fetchMediaUrl(clip.id);
      urlRef.current = url;
      setVideoUrl(url);
    } catch (err) {
      handleError(err, setVideoError);
    } finally {
      setIsVideoLoading(false);
    }
  };

  const closePlayer = useCallback(() => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = '';
    setVideoUrl('');
    setVideoError('');
    setSelected(null);
  }, []);

  useEffect(() => {
    if (!selected) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') closePlayer();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selected, closePlayer]);

  const exportClip = async (clip) => {
    if (clip.upload_status !== 'uploaded') {
      setError('This clip has not finished uploading from the phone.');
      return;
    }
    try {
      const url = await fetchMediaUrl(clip.id);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${clip.cap_code || 'clip'}-${clip.id}.mp4`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      handleError(err, setError);
    } finally {
      refreshClips();
    }
  };

  const deleteClip = async (clip) => {
    setIsDeleting(true);
    try {
      await deleteMedia(clip.id);
      if (selected?.id === clip.id) closePlayer();
      setClips((current) => current.filter((c) => c.id !== clip.id));
      setError('');
    } catch (err) {
      handleError(err, setError);
    } finally {
      setIsDeleting(false);
      setClipToDelete(null);
      refreshClips();
    }
  };

  // Triggered when clicking "View recordings >" on a live camera card
  const handleFilterFromCameraCard = (enforcerId) => {
    const match = enforcerRecords.find((e) => e.id === enforcerId);
    if (match?.fullName) {
      setSearch(match.fullName);
      setPage(1);
    }
    clipsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const needle = search.trim().toLowerCase();
  const filtered = clips
    .filter(
      (c) =>
        !needle ||
        `${c.enforcer || ''} ${c.cap_code || ''} ${c.id}`.toLowerCase().includes(needle)
    )
    .sort((a, b) => (newestFirst ? 1 : -1) * (new Date(b.recorded_at) - new Date(a.recorded_at)));

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages);
  const shown = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const waiting = clips.filter((c) => c.upload_status !== 'uploaded').length;

  return (
    <div className={s.page}>
      <Navbar activeTab="Camera" onTabChange={onTabChange} onLogout={onLogout} />

      <main className={s.main}>
        <div className={s.container}>
          {/* PAGE HEADER */}
          <div className={s.header}>
            <div>
              <h1 className={s.title}>Camera Monitoring</h1>
              <p className={s.subtitle}>
                CCTV previews and recorded clip management for all deployment posts.
              </p>
            </div>
          </div>

          {error && (
            <div role="alert" className={s.errorBanner}>
              <Icon icon="lucide:circle-alert" width="18" height="18" />
              <span>{error}</span>
            </div>
          )}

          {/* LIVE CAMERAS 3-COLUMN GRID */}
          <LiveCameras
            onSessionEnded={onSessionEnded}
            onStopped={watchForRecording}
            onFilterCamera={handleFilterFromCameraCard}
          />

          {/* RECORDED CLIPS CARD */}
          <section ref={clipsSectionRef} className={s.clipsCard} aria-label="Recorded clips">
            <div className={s.clipsHeader}>
              <div>
                <h2 className={s.clipsTitle}>Recorded clips</h2>
                <p className={s.clipsSub}>
                  Recordings retained for deployment posts.
                  {waiting > 0 ? ` · ${waiting} still uploading from the phone` : ''}
                </p>
              </div>
              <span className={s.clipsCountBadge}>
                {filtered.length} clip{filtered.length === 1 ? '' : 's'}
              </span>
            </div>

            {/* SEARCH & SORT TOOLBAR */}
            <div className={s.filterBar}>
              <div className={s.searchWrap}>
                <Icon icon="lucide:search" width="16" height="16" className={s.searchIcon} />
                <input
                  type="text"
                  placeholder="Search enforcer, CAP code, or clip ID..."
                  aria-label="Search clips"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className={s.searchInput}
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setPage(1);
                    }}
                    aria-label="Clear search"
                    className={s.searchClear}
                  >
                    <Icon icon="lucide:x" width="14" height="14" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setNewestFirst(!newestFirst)}
                className={s.sortBtn}
              >
                <span>Time &amp; Date</span>
                <Icon
                  icon={newestFirst ? 'lucide:arrow-down' : 'lucide:arrow-up'}
                  width="14"
                  height="14"
                />
              </button>
            </div>

            {/* RECORDED CLIPS TABLE */}
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr className={s.theadRow}>
                    <th className={s.th}>CAMERA NAME</th>
                    <th className={s.th}>RECORDING DATE</th>
                    <th className={s.th}>START TIME</th>
                    <th className={s.th}>DURATION</th>
                    <th className={s.th}>CAP / SIZE</th>
                    <th className={s.th}>PLAYBACK</th>
                    <th className={s.thRight}>EXPORT</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.length === 0 ? (
                    <tr>
                      <td colSpan={7} className={s.emptyCell}>
                        {isLoading
                          ? 'Loading clips...'
                          : needle
                          ? `No recorded clips match "${search}".`
                          : 'No recorded clips yet.'}
                      </td>
                    </tr>
                  ) : (
                    shown.map((clip) => {
                      const isSelected = selected?.id === clip.id;
                      const isUploaded = clip.upload_status === 'uploaded';
                      return (
                        <tr
                          key={clip.id}
                          className={isSelected ? s.trSelected : s.tr}
                          onClick={() => play(clip)}
                        >
                          <td className={s.td}>
                            <div className={s.camName}>
                              {clip.enforcer || 'Unknown Enforcer'}
                              {!isUploaded && (
                                <span className={s.statusWait}>{clip.upload_status}</span>
                              )}
                            </div>
                            <div className={s.camSub}>Clip #{clip.id}</div>
                          </td>
                          <td className={s.td}>{formatClipDate(clip.recorded_at)}</td>
                          <td className={s.td}>{formatClipTime(clip.recorded_at)}</td>
                          <td className={s.td}>
                            <span className={s.monoText}>
                              {formatDuration(clip.duration_seconds)}
                            </span>
                          </td>
                          <td className={s.td}>
                            <div className="font-mono text-xs font-bold text-slate-800">
                              {clip.cap_code || '—'}
                            </div>
                            <div className={s.camSub}>{formatSize(clip.size_bytes)}</div>
                          </td>
                          <td className={s.td}>
                            <button
                              type="button"
                              className={s.playBtn}
                              onClick={(e) => {
                                e.stopPropagation();
                                play(clip);
                              }}
                              aria-label={`Play clip ${clip.id}`}
                            >
                              <Icon icon="lucide:play" width="13" height="13" />
                              <span>Play</span>
                            </button>
                          </td>
                          <td className={s.td}>
                            <div className={s.actionsEnd}>
                              <button
                                type="button"
                                className={s.exportBtn}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setClipToExport(clip);
                                }}
                                disabled={!isUploaded}
                              >
                                <Icon icon="lucide:download" width="13" height="13" />
                                <span>Export</span>
                              </button>
                              <button
                                type="button"
                                className={s.deleteBtn}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setClipToDelete(clip);
                                }}
                                aria-label={`Delete clip ${clip.id}`}
                              >
                                <Icon icon="lucide:trash-2" width="13" height="13" />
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

            {/* PAGINATION */}
            {pages > 1 && (
              <nav className={s.paginationBar} aria-label="Pages">
                <span>
                  Page <b>{safePage}</b> of <b>{pages}</b>
                </span>
                <div className={s.pageBtns}>
                  <button
                    type="button"
                    className={s.pageBtn}
                    disabled={safePage === 1}
                    onClick={() => setPage(1)}
                    aria-label="First page"
                  >
                    <Icon icon="lucide:chevrons-left" width="15" height="15" />
                  </button>
                  <button
                    type="button"
                    className={s.pageBtn}
                    disabled={safePage === 1}
                    onClick={() => setPage(safePage - 1)}
                    aria-label="Previous page"
                  >
                    <Icon icon="lucide:chevron-left" width="15" height="15" />
                  </button>
                  <span className={s.pageBadge}>{safePage}</span>
                  <button
                    type="button"
                    className={s.pageBtn}
                    disabled={safePage === pages}
                    onClick={() => setPage(safePage + 1)}
                    aria-label="Next page"
                  >
                    <Icon icon="lucide:chevron-right" width="15" height="15" />
                  </button>
                  <button
                    type="button"
                    className={s.pageBtn}
                    disabled={safePage === pages}
                    onClick={() => setPage(pages)}
                    aria-label="Last page"
                  >
                    <Icon icon="lucide:chevrons-right" width="15" height="15" />
                  </button>
                </div>
              </nav>
            )}
          </section>
        </div>
      </main>

      {/* CLIP PLAYER POP-UP */}
      {selected && (
        <div className={s.backdrop} onClick={closePlayer}>
          <div
            className={s.modal}
            role="dialog"
            aria-modal="true"
            aria-label="Clip player"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={s.modalHead}>
              <div>
                <h3 className={s.modalTitle}>
                  {selected.enforcer || 'Unknown enforcer'}
                  {selected.cap_code ? ` · ${selected.cap_code}` : ''}
                </h3>
                <p className={s.modalMeta}>
                  Recorded {formatDateTime(selected.recorded_at)} ·{' '}
                  {formatDuration(selected.duration_seconds)} · {formatSize(selected.size_bytes)}
                  {selected.alert_id ? ` · linked to alert #${selected.alert_id}` : ''}
                </p>
              </div>
              <button
                type="button"
                className={s.modalCloseBtn}
                onClick={closePlayer}
                aria-label="Close player"
              >
                <Icon icon="lucide:x" width="18" height="18" />
              </button>
            </div>
            <div className={s.modalScreen}>
              {videoUrl ? (
                <video key={videoUrl} src={videoUrl} controls autoPlay className={s.modalVideo} />
              ) : (
                <div className={s.modalEmpty}>
                  <Icon icon="lucide:video-off" width="28" height="28" className="text-slate-500" />
                  <span>{isVideoLoading ? 'Loading clip...' : videoError || 'Loading clip...'}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {clipToExport && (
        <ConfirmDialog
          title="Are you sure?"
          text="Are you sure you want to EXPORT this clip? The video is saved to this computer."
          yesLabel="Export"
          noLabel="CANCEL"
          onYes={() => {
            const clip = clipToExport;
            setClipToExport(null);
            exportClip(clip);
          }}
          onNo={() => setClipToExport(null)}
        />
      )}

      {clipToDelete && (
        <ConfirmDialog
          danger
          title="Delete this clip?"
          text={`This permanently deletes the clip from ${clipToDelete.enforcer || 'an enforcer'} (${formatDateTime(clipToDelete.recorded_at)}). The video cannot be recovered.`}
          yesLabel={isDeleting ? 'Deleting...' : 'Delete'}
          noLabel="CANCEL"
          onYes={() => {
            if (!isDeleting) deleteClip(clipToDelete);
          }}
          onNo={() => {
            if (!isDeleting) setClipToDelete(null);
          }}
        />
      )}
    </div>
  );
}