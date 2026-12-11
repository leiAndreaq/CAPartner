export const alertsPageStyles = {
  // Page Layout (offsets 256px left sidebar on desktop)
  page: "min-h-screen bg-[#f8fafc] pb-20 lg:pb-10",
  main: "lg:pl-[256px]",
  container: "mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-7",

  // Page Header (consistent typography across Overview, Monitoring, Camera & Activity)
  header: "mb-6 flex flex-wrap items-start justify-between gap-4",
  title: "m-0 text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-900",
  subtitle: "mt-1 text-sm text-slate-500",
  liveSyncPill: "inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/80 px-3.5 py-1.5 text-xs font-bold text-emerald-800",
  liveSyncDot: "h-2 w-2 rounded-full bg-emerald-500 animate-pulse",

  // Notice Banner
  noticeBase: "mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium",
  noticeSuccess: "border-emerald-200 bg-emerald-50 text-emerald-800",
  noticeError: "border-red-200 bg-red-50 text-red-700",
  noticeText: "flex items-center gap-2",
  noticeClose: "border-none bg-transparent p-1 text-current opacity-70 hover:opacity-100 font-bold cursor-pointer",

  // 3-Column Forest-Green Summary Cards (Icon on Right)
  statsGrid: "mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3",
  statCard: "relative overflow-hidden rounded-2xl border border-[#0a4d27] bg-gradient-to-br from-[#053319] to-[#084724] p-5 text-white shadow-sm flex items-center justify-between gap-4",
  statLabel: "text-[11px] font-bold tracking-[0.08em] text-emerald-200/75 uppercase",
  statValueWhite: "mt-1.5 text-3xl font-extrabold tracking-tight text-white leading-none",
  statValueRed: "mt-1.5 text-3xl font-extrabold tracking-tight text-red-300 leading-none",
  statValueAmber: "mt-1.5 text-3xl font-extrabold tracking-tight text-amber-300 leading-none",
  statSub: "mt-1.5 text-xs text-emerald-100/65",
  statIconWrapGreen: "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-emerald-200 ring-1 ring-inset ring-white/15",
  statIconWrapRed: "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-500/20 text-red-200 ring-1 ring-inset ring-red-400/25",
  statIconWrapAmber: "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-200 ring-1 ring-inset ring-amber-400/25",

  // Enhanced Subheader / Status & Type Filter Bar
  toolbarCard: "mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs",
  segmentedGroup: "flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/70 bg-slate-100/80 p-1.5",
  tabBase: "inline-flex items-center gap-2 rounded-lg border-none px-3.5 py-2 text-xs sm:text-[13px] font-bold transition-all cursor-pointer",
  tabActive: "bg-[#053319] text-white shadow-xs",
  tabInactive: "bg-transparent text-slate-600 hover:bg-white/80 hover:text-slate-900",
  tabBadgeActive: "rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-extrabold text-white leading-none",
  tabBadgeInactive: "rounded-full bg-slate-200/90 px-2 py-0.5 text-[10px] font-extrabold text-slate-700 leading-none",

  typeFilterWrap: "flex items-center gap-2.5",
  typeFilterLabel: "hidden sm:inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-400 uppercase",
  typeSelect: "h-10 min-w-[165px] rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 text-xs sm:text-[13px] font-bold text-slate-800 transition hover:bg-white focus:border-[#053319] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#053319]/15 cursor-pointer",

  // 2-Column Incident Cards Grid
  emptyBox: "rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center text-sm font-semibold text-slate-500",
  cardsGrid: "grid grid-cols-1 gap-5 xl:grid-cols-2",

  // Individual Alert Card
  cardBase: "flex flex-col justify-between overflow-hidden rounded-2xl border bg-white shadow-2xs transition-all hover:shadow-md",
  cardSosPulse: "border-red-300 ring-1 ring-red-200/70",
  cardDefaultBorder: "border-slate-200/90",
  cardUnreadTint: "bg-amber-50/25",

  // Card Top Header
  cardHead: "flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4",
  cardHeadLeft: "flex items-start gap-3 min-w-0",
  typeIconBase: "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
  typeIconRed: "bg-red-50 text-red-600",
  typeIconAmber: "bg-amber-50 text-amber-600",
  typeIconSky: "bg-sky-50 text-sky-600",
  typeIconSlate: "bg-slate-100 text-slate-700",

  badgesRow: "flex flex-wrap items-center gap-1.5",
  typeBadgeBase: "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-extrabold tracking-wider uppercase",
  typeBadgeRed: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200/80",
  typeBadgeAmber: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80",
  typeBadgeSky: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200/80",
  typeBadgeSlate: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200/80",

  statusBadgeBase: "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold",
  statusNew: "bg-red-100/80 text-red-700",
  statusAck: "bg-amber-100/80 text-amber-800",
  statusResolved: "bg-emerald-100/80 text-emerald-800",

  unreadPill: "inline-flex items-center gap-1 rounded-full bg-amber-100/70 px-2 py-0.5 text-[10px] font-extrabold text-amber-800",
  cardTitle: "mt-1.5 text-base font-extrabold text-slate-900 leading-snug",
  cardTimestamp: "shrink-0 text-right font-mono text-[11px] font-semibold text-slate-400",

  // Card Middle Body (2x2 Telemetry & Info Sub-cards + Detail Note)
  cardBody: "flex flex-1 flex-col gap-3.5 px-5 py-4",
  telemetryGrid: "grid grid-cols-1 gap-2.5 sm:grid-cols-2",
  infoTile: "rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5",
  infoLabel: "flex items-center gap-1.5 text-[10px] font-bold tracking-[0.08em] text-slate-400 uppercase",
  infoValue: "mt-1 text-xs font-bold text-slate-800 leading-relaxed",
  mapLink: "ml-2 inline-flex items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-extrabold text-emerald-700 hover:bg-emerald-100",
  dispatchNote: "mt-0.5 text-[11px] font-bold text-emerald-700",
  detailBanner: "rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-xs text-slate-600 leading-relaxed",

  // Card Bottom Action Footer
  cardFooter: "flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3",
  primaryActions: "flex flex-wrap items-center gap-2",
  secondaryActions: "flex flex-wrap items-center gap-2",

  btnAck: "inline-flex h-8 items-center gap-1.5 rounded-lg bg-red-600 px-3 text-xs font-bold text-white shadow-2xs transition hover:bg-red-700 disabled:opacity-50 cursor-pointer border-none",
  btnDispatch: "inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-bold text-amber-800 transition hover:bg-amber-100 disabled:opacity-50 cursor-pointer",
  btnResolve: "inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#053319] px-3 text-xs font-bold text-white shadow-2xs transition hover:bg-[#084724] disabled:opacity-50 cursor-pointer border-none",
  btnGhost: "inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer",
  btnEnforcer: "inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 cursor-pointer",
};