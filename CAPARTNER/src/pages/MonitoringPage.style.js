export const monitoringStyles = {
  // Page Wrapper (offsets 256px left sidebar on desktop)
  page: "min-h-screen bg-[#f8fafc] pb-20 lg:pb-10",
  main: "lg:pl-[256px]",
  container: "mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-7",

  // Page Header Row (consistent with OverviewPage typography)
  header: "mb-6 flex flex-wrap items-start justify-between gap-4",
  title: "m-0 text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-900",
  subtitle: "mt-1 text-sm text-slate-500",
  summaryRow: "mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-500",
  summaryStrong: "font-mono font-bold text-[#053319]",
  summaryBad: "font-semibold text-red-600",
  addBtn: "inline-flex items-center gap-2 rounded-xl bg-[#053319] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#084724] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer border-none",

  // Notice Banner
  noticeBase: "mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium",
  noticeSuccess: "border-emerald-200 bg-emerald-50 text-emerald-800",
  noticeError: "border-red-200 bg-red-50 text-red-700",
  noticeText: "flex items-center gap-2",
  noticeClose: "border-none bg-transparent p-1 text-current opacity-70 hover:opacity-100 font-bold cursor-pointer",

  // Main White Card Shell (Tabs + Search/Refresh + Table)
  cardShell: "overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs",

  // Top Underlined Filter Tabs Bar
  tabsBar: "flex items-center gap-6 overflow-x-auto border-b border-slate-200/80 px-6 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
  tabBtnBase: "relative inline-flex items-center gap-2 whitespace-nowrap border-none bg-transparent py-3.5 text-sm transition-colors cursor-pointer",
  tabBtnActive: "font-bold text-slate-900 after:absolute after:inset-x-0 after:bottom-0 after:h-[2.5px] after:rounded-full after:bg-[#053319]",
  tabBtnInactive: "font-medium text-slate-500 hover:text-slate-800",
  tabCountBase: "inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold",
  tabCountActive: "bg-slate-200/80 text-slate-800",
  tabCountInactive: "bg-slate-100 text-slate-500",

  // Search Input + Refresh Data Row
  toolbar: "flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4",
  searchWrap: "relative flex w-full max-w-[380px] items-center",
  searchIcon: "pointer-events-none absolute left-3.5 text-slate-400",
  searchInput: "w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-8 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 transition focus:border-[#053319] focus:outline-none focus:ring-2 focus:ring-[#053319]/15",
  searchClear: "absolute right-2.5 border-none bg-transparent p-1 text-slate-400 hover:text-slate-600 cursor-pointer",
  refreshBtn: "inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer",

  // Enforcer Table
  tableWrap: "w-full overflow-x-auto",
  table: "w-full min-w-[920px] border-collapse text-left text-sm",
  theadRow: "border-b border-slate-200/80 bg-slate-50/60",
  th: "px-6 py-3.5 text-[11px] font-bold tracking-[0.08em] text-slate-400 uppercase",
  thRight: "px-6 py-3.5 text-right text-[11px] font-bold tracking-[0.08em] text-slate-400 uppercase",
  tr: "border-b border-slate-100 last:border-b-0 transition-colors hover:bg-slate-50/80",
  td: "px-6 py-4 align-middle text-slate-700",
  emptyCell: "px-6 py-12 text-center text-sm font-medium text-slate-400",

  // Name + Initials Avatar Cell
  nameCell: "flex items-center gap-3",
  avatarTone: {
    green: "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-extrabold text-emerald-700",
    amber: "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-xs font-extrabold text-amber-600",
    red: "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-xs font-extrabold text-red-500",
    grey: "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-extrabold text-slate-600",
  },
  enforcerName: "font-bold text-slate-900 leading-snug",
  enforcerEmail: "text-xs text-slate-400 truncate max-w-[200px]",
  badgeText: "font-mono text-xs sm:text-sm font-semibold text-slate-700",

  // Status Pill
  statusPillBase: "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap",
  statusDot: "h-1.5 w-1.5 rounded-full bg-current",
  statusTone: {
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-600",
    grey: "bg-slate-100 text-slate-600",
  },

  // Location / CAP ID Cell
  locEyebrow: "text-[10px] font-bold tracking-[0.06em] text-slate-400 uppercase",
  locText: "mt-0.5 text-xs sm:text-sm font-semibold text-slate-800",
  postText: "text-xs sm:text-sm font-semibold text-slate-800",
  capSubText: "mt-0.5 text-xs text-slate-400",

  // Actions Column Buttons (Soft Green View + Soft Red Delete)
  actionsCell: "flex items-center justify-end gap-2",
  viewBtn: "inline-flex items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50/80 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 cursor-pointer",
  deleteBtn: "inline-flex items-center gap-1.5 rounded-lg border border-red-200/80 bg-red-50/80 px-3 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50 cursor-pointer",

  // Individual Enforcer Detail View
  detailWrap: "flex flex-col gap-6",
  backBar: "flex items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-3.5 shadow-2xs",
  backBtn: "inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 cursor-pointer",
  detailCard: "rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs",
  detailCardTitle: "m-0 text-base font-extrabold text-slate-900",
  detailCardSub: "mt-1 mb-4 pb-3 border-b border-slate-100 text-xs text-slate-500",
  factsGrid: "grid grid-cols-1 gap-4 sm:grid-cols-2",
  factItem: "flex items-center justify-between gap-3 rounded-xl bg-slate-50/80 border border-slate-100 px-4 py-3 text-xs",
  factLabel: "font-bold text-slate-500",
  factValue: "font-extrabold text-slate-900 text-right",
  factBad: "font-extrabold text-red-600 text-right",
  selectSmall: "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#053319] focus:border-[#053319] focus:outline-none cursor-pointer",
  actionBtnsRow: "mt-5 flex flex-wrap items-center gap-2.5 pt-4 border-t border-slate-100",
  actionBtn: "inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer",
  actionBtnDanger: "inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50 cursor-pointer",
  mutedText: "m-0 text-xs text-slate-500",

  // Add Enforcer Modal
  backdrop: "fixed inset-0 z-[1250] flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-xs",
  modal: "my-auto w-full max-w-[560px] overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200",
  modalHead: "relative bg-[#053319] px-8 py-6 text-white",
  modalTitle: "m-0 text-xl font-extrabold tracking-tight",
  modalSub: "mt-1 text-xs text-emerald-200/80",
  modalCloseBtn: "absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-lg border-none bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer",
  form: "flex flex-col gap-4 px-6 py-6 sm:px-8",
  formSectionTitle: "m-0 pb-2 border-b border-slate-100 text-xs font-bold tracking-wider text-[#053319] uppercase",
  formError: "flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-600",
  label: "mb-1.5 block text-xs font-bold text-slate-700",
  input: "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#053319] focus:outline-none focus:ring-2 focus:ring-[#053319]/15",
  formPair: "grid grid-cols-1 gap-4 sm:grid-cols-2",
  select: "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-[#053319] focus:outline-none focus:ring-2 focus:ring-[#053319]/15 cursor-pointer",
  formButtons: "mt-3 flex items-center justify-end gap-3 pt-4 border-t border-slate-100",
  submitBtn: "rounded-xl bg-[#053319] px-6 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#084724] disabled:opacity-60 cursor-pointer border-none",
  clearBtn: "rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 cursor-pointer",
};