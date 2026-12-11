export const cameraPageStyles = {
  // Page Layout (offsets 256px left sidebar on desktop)
  page: "min-h-screen bg-[#f8fafc] pb-20 lg:pb-10",
  main: "lg:pl-[256px]",
  container: "mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-7",

  // Page Header (consistent typography with OverviewPage & MonitoringPage)
  header: "mb-6 flex flex-wrap items-start justify-between gap-4",
  title: "m-0 text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-900",
  subtitle: "mt-1 text-sm text-slate-500",

  // Error Banner
  errorBanner: "mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700",

  // Recorded Clips Card Shell
  clipsCard: "overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs",
  clipsHeader: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-5",
  clipsTitle: "m-0 text-lg font-extrabold tracking-tight text-slate-900",
  clipsSub: "mt-1 text-xs sm:text-sm text-slate-500",
  clipsCountBadge: "inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700",

  // Toolbar (Live Search + Time & Date Sort)
  filterBar: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/40 px-6 py-4",
  searchWrap: "relative flex w-full max-w-[360px] items-center",
  searchIcon: "pointer-events-none absolute left-3.5 text-slate-400",
  searchInput: "h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-8 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 shadow-2xs transition focus:border-[#053319] focus:outline-none focus:ring-2 focus:ring-[#053319]/15",
  searchClear: "absolute right-2.5 border-none bg-transparent p-1 text-slate-400 hover:text-slate-600 cursor-pointer",
  sortBtn: "inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 cursor-pointer",

  // Recordings Table
  tableWrap: "w-full overflow-x-auto",
  table: "w-full min-w-[920px] border-collapse text-left text-sm",
  theadRow: "border-b border-slate-200/80 bg-slate-50/60",
  th: "px-6 py-3.5 text-[11px] font-bold tracking-[0.08em] text-slate-400 uppercase",
  thRight: "px-6 py-3.5 text-right text-[11px] font-bold tracking-[0.08em] text-slate-400 uppercase",
  tr: "border-b border-slate-100 last:border-b-0 transition-colors hover:bg-slate-50/80 cursor-pointer",
  trSelected: "border-b border-slate-100 last:border-b-0 bg-emerald-50/50 cursor-pointer",
  td: "px-6 py-4 align-middle text-xs sm:text-sm text-slate-700",
  emptyCell: "px-6 py-12 text-center text-sm font-medium text-slate-400",

  // Cell Typography & Badges
  camName: "font-bold text-slate-900",
  camSub: "mt-0.5 font-mono text-[11px] text-slate-400",
  monoText: "font-mono text-xs sm:text-sm text-slate-700",
  statusWait: "ml-2 inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700",

  // Action Buttons
  playBtn: "inline-flex items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50/80 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 cursor-pointer",
  actionsEnd: "flex items-center justify-end gap-2",
  exportBtn: "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer",
  deleteBtn: "inline-flex items-center gap-1.5 rounded-lg border border-red-200/80 bg-red-50/80 px-3 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-100 cursor-pointer",

  // Pagination Bar
  paginationBar: "flex items-center justify-between border-t border-slate-100 px-6 py-3.5 text-xs text-slate-500",
  pageBtns: "flex items-center gap-1.5",
  pageBtn: "flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer",
  pageBadge: "flex h-8 min-w-[32px] items-center justify-center rounded-lg bg-[#053319] px-2.5 text-xs font-extrabold text-white",

  // Clip Player Modal
  backdrop: "fixed inset-0 z-[1250] flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-xs",
  modal: "w-full max-w-[900px] overflow-hidden rounded-2xl border border-slate-700/80 bg-[#111922] shadow-2xl",
  modalHead: "flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-4 text-white",
  modalTitle: "m-0 text-base font-extrabold text-white",
  modalMeta: "mt-1 font-mono text-xs text-slate-400",
  modalCloseBtn: "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-none bg-white/10 text-white transition hover:bg-white/20 cursor-pointer",
  modalScreen: "flex aspect-video w-full items-center justify-center bg-black",
  modalVideo: "max-h-[70vh] h-full w-full bg-black",
  modalEmpty: "flex flex-col items-center gap-2.5 px-4 text-center text-xs font-medium text-slate-400",
};