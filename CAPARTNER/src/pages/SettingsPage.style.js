export const settingsPageStyles = {
  // Page Layout (offsets 256px left sidebar on desktop)
  page: "min-h-screen bg-[#f8fafc] pb-20 lg:pb-10",
  main: "lg:pl-[256px]",
  container: "mx-auto max-w-[1440px] px-4 py-6 sm:px-8 sm:py-7",

  // Page Header (consistent typography with Overview, Monitoring, Camera, Activity & Alerts)
  header: "mb-6 flex flex-wrap items-start justify-between gap-4",
  title: "m-0 text-2xl sm:text-[26px] font-extrabold tracking-tight text-slate-900",
  subtitle: "mt-1 text-sm text-slate-500",

  // Feedback Notice Banner
  noticeBase: "mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium",
  noticeSuccess: "border-emerald-200 bg-emerald-50 text-emerald-800",
  noticeError: "border-red-200 bg-red-50 text-red-700",
  noticeText: "flex items-center gap-2",
  noticeClose: "border-none bg-transparent p-1 text-current opacity-70 hover:opacity-100 font-bold cursor-pointer",

  // 2-Column Main Settings Grid
  grid: "grid grid-cols-1 gap-6 lg:grid-cols-12 items-start",

  // LEFT COLUMN: Forest-Green System Limits Card
  darkCard: "lg:col-span-7 overflow-hidden rounded-2xl border border-[#0a4d27] bg-gradient-to-br from-[#053319] to-[#084724] p-6 sm:p-7 text-white shadow-sm",
  darkHead: "flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-5",
  darkTitleWrap: "flex items-center gap-3",
  darkIconBadge: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-emerald-200 ring-1 ring-inset ring-white/15",
  darkTitle: "m-0 text-lg font-extrabold tracking-tight text-white",
  darkSub: "mt-0.5 text-xs text-emerald-200/75",
  darkLoading: "py-10 text-center text-sm font-medium text-emerald-200/80",

  // Form & Fieldset Sections inside Dark Card
  form: "mt-5 flex flex-col gap-5",
  fieldset: "m-0 rounded-xl border border-white/10 bg-white/[0.05] p-4 sm:p-5",
  legend: "px-1 text-sm font-extrabold tracking-tight text-white",
  groupNote: "mt-1 mb-4 text-xs text-emerald-100/70 leading-relaxed",
  fieldsGrid: "grid grid-cols-1 gap-4 sm:grid-cols-2",
  fieldFull: "sm:col-span-2",

  // Input Field & Range Badge
  fieldWrap: "flex flex-col gap-1.5",
  fieldLabelRow: "flex items-center justify-between gap-2",
  fieldLabel: "text-xs font-semibold text-emerald-50",
  rangeBadge: "rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-200",
  inputBase: "h-10 w-full rounded-xl border bg-white px-3.5 text-sm font-bold text-slate-900 shadow-2xs transition focus:outline-none focus:ring-2",
  inputNormal: "border-white/20 focus:border-emerald-300 focus:ring-emerald-300/30",
  inputError: "border-red-400 ring-2 ring-red-400/40 focus:border-red-400 focus:ring-red-400/40",
  fieldErrorText: "flex items-center gap-1 text-[11px] font-bold text-red-200",

  // Save Limits Footer Row
  saveRow: "mt-1 flex items-center justify-end border-t border-white/10 pt-5",
  saveBtn: "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-white px-6 text-xs sm:text-sm font-extrabold text-[#053319] shadow-sm transition hover:bg-emerald-50 disabled:cursor-wait disabled:opacity-60 cursor-pointer border-none",

  // RIGHT COLUMN: Stacked White Cards
  rightStack: "lg:col-span-5 flex flex-col gap-6",
  whiteCard: "overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs",
  cardHead: "flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4",
  cardHeadLeft: "flex items-center gap-2.5",
  cardIconWrap: "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#053319]",
  cardTitle: "m-0 text-base font-extrabold tracking-tight text-slate-900",
  cardSubNote: "border-b border-slate-100 bg-slate-50/50 px-6 py-2.5 text-xs text-slate-500",

  // Notification Preference Rows
  prefList: "divide-y divide-slate-100",
  prefRow: "flex items-center justify-between gap-4 px-6 py-3.5 transition-colors hover:bg-slate-50/60",
  prefTitle: "block text-xs sm:text-sm font-bold text-slate-800",
  prefNote: "mt-0.5 block text-xs text-slate-500",

  // Custom Toggle Switch (scoped only to SettingsPage)
  switchBase: "relative inline-flex !h-6 !min-h-0 !w-11 shrink-0 items-center rounded-full border-none !p-0.5 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#053319]/25 cursor-pointer",
  switchOn: "bg-[#053319]",
  switchOff: "bg-slate-300",
  switchThumbBase: "pointer-events-none inline-block h-5 w-5 shrink-0 transform rounded-full bg-white shadow-xs transition-transform duration-200",
  switchThumbOn: "translate-x-5",
  switchThumbOff: "translate-x-0",

  // Admin Profile Section
  profileBody: "divide-y divide-slate-100 px-6 py-2",
  profileRow: "flex items-center justify-between gap-4 py-3.5 text-xs sm:text-sm",
  profileLabel: "font-medium text-slate-500",
  profileValue: "font-bold text-slate-900 text-right break-all",

  // End Session Card
  sessionCard: "overflow-hidden rounded-2xl border border-red-200/80 bg-white p-6 shadow-2xs",
  sessionHead: "flex items-center gap-2.5",
  sessionIconWrap: "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-600",
  sessionTitle: "m-0 text-base font-extrabold text-slate-900",
  sessionText: "mt-2.5 mb-4 text-xs sm:text-sm text-slate-500 leading-relaxed",
  logoutBtn: "flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 text-xs sm:text-sm font-bold text-red-600 transition hover:bg-red-100 cursor-pointer",
  sessionFoot: "mt-3 block text-center text-[11px] text-slate-400",
};