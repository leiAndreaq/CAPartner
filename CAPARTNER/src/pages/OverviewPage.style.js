export const overviewStyles = {
  // Page Wrapper (offsets 256px left sidebar on desktop)
  page: "min-h-screen bg-[#f8fafc] pb-20 lg:pb-10",
  main: "lg:pl-[256px]",
  container: "mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-7",

  // Page Header
  header: "mb-6 flex flex-wrap items-start justify-between gap-4",
  title: "m-0 text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-900",
  subtitle: "mt-1 text-sm text-slate-500",
  updatedPill: "inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 shadow-2xs",

  // Error & Empty States
  errorBanner: "mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700",
  errorText: "flex items-center gap-2",
  retryButton: "rounded-lg bg-[#053319] px-4 py-2 text-xs font-semibold text-white hover:bg-[#084724] cursor-pointer",
  emptyCard: "col-span-full flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 shadow-2xs",
  emptyIcon: "mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#053319]",

  // Top 4 KPI Summary Cards
  kpiGrid: "mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4",
  kpiCard: "flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs",
  kpiIconTotal: "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600",
  kpiIconNormal: "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600",
  kpiIconAttention: "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500",
  kpiIconOffline: "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-500",
  kpiLabel: "text-xs font-medium text-slate-500",
  kpiValue: "mt-0.5 text-2xl font-extrabold text-slate-900 leading-tight",
  kpiSub: "mt-0.5 text-[11px] text-slate-400",

  // Enforcer Cards Grid (Green = Active/Normal, Yellow = Attention, Red = Offline)
  cardsGrid: "mb-10 grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3",
  cardBase: "group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 border-t-[4px] bg-white shadow-2xs transition-all hover:shadow-md",
  cardTopTone: {
    normal: "border-t-emerald-500",
    attention: "border-t-amber-400",
    offline: "border-t-red-500",
  },
  cardBody: "flex flex-1 flex-col p-5",

  // Card Header (Initials Avatar, Enforcer Index, Name, Badge & Status Pill)
  cardHead: "flex items-start justify-between gap-3",
  cardIdentity: "flex items-center gap-3 min-w-0",
  initialsBox: {
    normal: "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-sm font-extrabold text-emerald-700",
    attention: "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-sm font-extrabold text-amber-600",
    offline: "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-sm font-extrabold text-red-500",
  },
  enforcerEyebrow: "text-[10px] font-bold tracking-[0.08em] text-slate-400 uppercase",
  enforcerName: "truncate text-base font-extrabold text-slate-900 leading-snug",
  badgeRow: "mt-0.5 flex items-center gap-1.5 text-xs text-slate-500",
  badgeDot: {
    normal: "h-1.5 w-1.5 rounded-full bg-emerald-500",
    attention: "h-1.5 w-1.5 rounded-full bg-amber-400",
    offline: "h-1.5 w-1.5 rounded-full bg-red-500",
  },

  // Status Pill on Card Top-Right
  statusPillBase: "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold",
  statusPillDot: "h-1.5 w-1.5 rounded-full bg-current",
  statusPillTone: {
    normal: "bg-emerald-50 text-emerald-700",
    attention: "bg-amber-50 text-amber-700",
    offline: "bg-red-50 text-red-600",
  },

  // Assigned Deployment Post Box
  postBox: "mt-4 rounded-xl bg-slate-50/90 border border-slate-100 px-3.5 py-2.5",
  postLabel: "text-[10px] font-bold tracking-[0.06em] text-slate-400 uppercase",
  postValueRow: "mt-1 flex items-center gap-2 text-xs font-bold text-slate-800",

  // 2x2 Vitals & Device Metrics Grid
  metricsGrid: "mt-3.5 grid grid-cols-2 gap-2.5",
  metricTile: "rounded-xl bg-slate-50/90 border border-slate-100 px-3.5 py-2.5",
  metricLabel: "text-[10px] font-bold tracking-[0.06em] text-slate-400 uppercase",
  metricValue: "mt-1 text-sm font-extrabold text-slate-900 tabular-nums",
  metricValueDanger: "mt-1 text-sm font-extrabold text-red-600 tabular-nums",
  metricValueMuted: "mt-1 text-sm font-bold text-slate-500",

  // Location & Connectivity Lines
  locationBlock: "mt-4 pt-3 border-t border-slate-100",
  locationLabelRow: "flex items-center gap-1.5 text-[10px] font-bold tracking-[0.06em] text-slate-400 uppercase",
  locationText: "mt-0.5 pl-4 text-xs font-semibold text-slate-700 truncate",
  connRow: "mt-3 flex flex-wrap items-center gap-4 text-[11px] font-semibold",
  connOnline: "inline-flex items-center gap-1.5 text-emerald-600",
  connOffline: "inline-flex items-center gap-1.5 text-red-500",
  connDotOnline: "h-1.5 w-1.5 rounded-full bg-emerald-500",
  connDotOffline: "h-1.5 w-1.5 rounded-full bg-red-500",

  // Bottom Mini Map & Action Footer
  miniMapWrap: "relative isolate mt-3.5 h-[120px] w-full overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100",
  noMap: "flex h-full flex-col items-center justify-center gap-1 text-xs font-medium text-slate-400",
  cardFooter: "mt-auto flex items-center justify-between pt-3 mt-3 border-t border-slate-100",
  reasonText: "truncate text-[11px] font-semibold text-amber-600",
  openMonitorBtn: "ml-auto inline-flex items-center gap-1 text-xs font-bold text-[#053319] hover:underline disabled:opacity-40 disabled:no-underline cursor-pointer bg-transparent border-none p-0",

  // Skeleton Loading Card
  skeletonCard: "flex min-h-[420px] flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5",
  skeletonBar: "animate-pulse rounded-lg bg-slate-100",

  // LIVE MAP + DEPLOYED POSTS SECTION
  liveSection: "mb-10 grid grid-cols-1 items-start gap-7 xl:grid-cols-[minmax(0,1fr)_360px] xl:grid-rows-[auto_1fr] xl:items-stretch",
  liveLeft: "contents",
  liveTitleWrap: "xl:col-start-1 xl:row-start-1",
  heading: "m-0 text-xl sm:text-[22px] font-extrabold text-[#053319]",
  caption: "mt-1 text-sm text-[#0d6e36]",
  liveMap: "relative isolate mt-4 h-[340px] sm:h-[430px] overflow-hidden rounded-xl border-[4px] border-[#0d6e36] shadow-md xl:col-start-1 xl:row-start-2",

  // Deployed Posts Sidebar Card
  postsAside: "flex flex-col overflow-hidden rounded-2xl border-2 border-[#0d6e36] bg-white pt-6 pb-2 shadow-md xl:col-start-2 xl:row-start-2 xl:mt-4 xl:self-stretch",
  postsTitle: "m-0 px-6 text-lg font-extrabold text-[#053319]",
  postsNote: "mt-1.5 mb-4 px-6 text-xs leading-5 text-slate-500",
  postBtn: "flex min-h-[78px] w-full items-center gap-3.5 border-t border-slate-200 bg-transparent px-6 text-left transition hover:bg-slate-50 disabled:cursor-default disabled:hover:bg-transparent xl:flex-1 cursor-pointer",
  postDot: "h-3 w-3 shrink-0 rounded-full",
  postText: "flex min-w-0 flex-1 flex-col gap-0.5",
  postName: "text-sm font-bold text-slate-900 truncate",
  postSector: "text-xs text-slate-500 truncate",
  postTime: "font-mono text-xs text-slate-400 shrink-0",

  // BOTTOM WHITE PANELS: Recent Alerts, Media Queue, Latest Admin Actions
  panelsGrid: "grid grid-cols-1 items-start gap-7 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]",
  sideCol: "flex flex-col gap-7",
  panel: "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs",
  panelHead: "flex min-h-[52px] items-center justify-between gap-3 bg-[#053319] px-6 text-white",
  panelHeadTitle: "m-0 flex items-center gap-2.5 text-[15px] font-bold",
  panelHeadBtn: "border-none bg-transparent p-0 text-xs font-bold text-white hover:underline cursor-pointer",
  panelBody: "px-6 pt-5 pb-6",
  panelEmpty: "px-5 py-10 text-center text-xs text-slate-400",

  // Alert Rows
  alertRow: "flex flex-wrap items-start gap-4 border-t border-slate-100 px-6 py-3.5 first:border-t-0 sm:flex-nowrap",
  alertDot: "mt-1.5 h-2 w-2 shrink-0 rounded-full bg-slate-300",
  alertDotNew: "mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-400",
  alertMain: "flex min-w-0 flex-1 flex-col",
  alertTitle: "text-xs font-bold text-slate-900",
  alertDetail: "truncate text-xs text-slate-500 mt-0.5",
  alertSide: "ml-6 flex w-full shrink-0 flex-row items-end justify-between gap-0.5 text-right sm:ml-0 sm:w-auto sm:flex-col",
  alertTime: "font-mono text-[11px] text-slate-400",
  alertStatus: "not-italic text-[10px] font-bold tracking-wider text-slate-400 uppercase",
  alertPending: "not-italic text-[10px] font-bold tracking-wider text-amber-600 uppercase",

  // Media Queue & Admin Actions
  muted: "m-0 text-xs text-slate-500",
  bigNumber: "mt-1 mb-3.5 font-mono text-3xl font-extrabold text-slate-900",
  noticeBox: "mb-4 flex gap-2.5 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800",
  noticeIcon: "mt-0.5 shrink-0",
  outlineBtn: "inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-[#053319] transition hover:bg-slate-50 cursor-pointer",
  actionsList: "m-0 mb-4 flex list-none flex-col gap-3 p-0",
  actionItem: "flex flex-col border-l-2 border-slate-200 pl-3",
  actionTitle: "text-xs font-bold text-slate-900",
  actionMeta: "text-[11px] text-slate-500 mt-0.5",
  textLink: "inline-flex items-center gap-1.5 border-none bg-transparent px-1 py-1 text-xs font-bold text-[#053319] hover:underline cursor-pointer",
};