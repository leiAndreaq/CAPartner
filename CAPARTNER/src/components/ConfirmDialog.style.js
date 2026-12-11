export const confirmDialogStyles = {
  // Blurred Dark Backdrop
  backdrop: "fixed inset-0 z-[1300] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs",

  // Dialog Card with Dark-Green Outer Stroke
  dialog: "w-full max-w-[400px] rounded-[20px] border-2 border-[#053319] bg-white p-6 shadow-2xl text-left",

  // Header Row (Soft Icon Badge + Bold Title)
  header: "flex items-center gap-3",
  iconWrapNormal: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-[#053319]",
  iconWrapDanger: "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600",
  title: "m-0 text-lg font-extrabold tracking-tight text-slate-900",

  // Message Text
  text: "mt-3.5 mb-0 text-[13px] leading-relaxed text-slate-500",

  // Side-by-Side Action Buttons (Cancel left, Confirm right)
  buttons: "mt-6 grid grid-cols-2 gap-3",
  cancelBtn: "inline-flex !h-10 !min-h-0 w-full items-center justify-center rounded-xl border-none bg-slate-100 px-4 text-xs sm:text-sm font-bold text-slate-700 transition hover:bg-slate-200/80 cursor-pointer",
  yesBtnNormal: "inline-flex !h-10 !min-h-0 w-full items-center justify-center rounded-xl border-none bg-[#053319] px-4 text-xs sm:text-sm font-bold text-white shadow-2xs transition hover:bg-[#084724] cursor-pointer",
  yesBtnDanger: "inline-flex !h-10 !min-h-0 w-full items-center justify-center rounded-xl border-none bg-red-600 px-4 text-xs sm:text-sm font-bold text-white shadow-2xs transition hover:bg-red-700 cursor-pointer",
};