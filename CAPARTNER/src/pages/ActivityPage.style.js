export const activityPageStyles = {
  // Page Layout (offsets 256px left sidebar on desktop)
  page: "min-h-screen bg-[#f8fafc] pb-20 lg:pb-10",
  main: "lg:pl-[256px]",
  container: "mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-7",

  // Page Header (consistent typography with OverviewPage & MonitoringPage)
  header: "mb-6 flex flex-wrap items-start justify-between gap-4",
  eyebrow: "mb-1 text-[11px] font-bold tracking-[0.12em] text-slate-500 uppercase",
  title: "m-0 text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-900",
  subtitle: "mt-1 text-sm text-slate-500",
  exportBtn: "inline-flex items-center gap-2 rounded-xl bg-[#053319] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-2xs transition hover:bg-[#084724] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer border-none",

  // Error Banner
  errorBanner: "mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700",

  // Standalone Search Bar
  searchRow: "mb-5",
  searchWrap: "relative flex w-full max-w-[380px] items-center",
  searchIcon: "pointer-events-none absolute left-3.5 text-slate-400",
  searchInput: "h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-8 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 shadow-2xs transition focus:border-[#053319] focus:outline-none focus:ring-2 focus:ring-[#053319]/15",
  searchClear: "absolute right-2.5 border-none bg-transparent p-1 text-slate-400 hover:text-slate-600 cursor-pointer",

  // 4-Column Filter Card Bar
  filterCard: "mb-6 grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4 shadow-2xs",
  filterGroup: "flex flex-col gap-1.5",
  filterLabel: "text-[10px] font-bold tracking-[0.08em] text-slate-400 uppercase",
  filterControl: "h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs sm:text-sm font-medium text-slate-800 transition focus:border-[#053319] focus:outline-none focus:ring-2 focus:ring-[#053319]/15 cursor-pointer",

  // Main Activity Table Card
  tableCard: "overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs",
  tableWrap: "w-full overflow-x-auto",
  table: "w-full min-w-[840px] border-collapse text-left text-sm",
  theadRow: "border-b border-slate-200/80 bg-slate-50/60",
  th: "px-6 py-3.5 text-[11px] font-bold tracking-[0.08em] text-slate-400 uppercase",
  tr: "border-b border-slate-100 last:border-b-0 transition-colors hover:bg-slate-50/80",
  td: "px-6 py-4 align-middle text-xs sm:text-sm text-slate-700",
  emptyCell: "px-6 py-12 text-center text-sm font-medium text-slate-400",

  // Cell Text
  timeText: "whitespace-nowrap text-xs sm:text-sm text-slate-500",
  eventTitle: "font-bold text-slate-900",
  descText: "text-slate-600",
  relatedMain: "font-medium text-slate-800",
  relatedSub: "mt-0.5 text-[11px] text-slate-400 capitalize",
  actorName: "font-semibold text-slate-800",
  actorKind: "mt-0.5 text-[11px] text-slate-400 capitalize",

  // Pagination Bar
  paginationBar: "mt-5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-slate-500",
  pagingCountBold: "font-bold text-slate-900",
  pageBtns: "flex items-center gap-1.5",
  pageBtn: "flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer",
  pageBadge: "flex h-9 min-w-[36px] items-center justify-center rounded-lg bg-[#053319] px-3 text-xs font-extrabold text-white shadow-2xs",
};