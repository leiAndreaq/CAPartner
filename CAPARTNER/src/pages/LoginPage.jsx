import { useState } from 'react';
import { Icon } from '@iconify/react';
import { adminLogin, getRememberedEmail, setRememberedEmail } from '../api';

const capLogo = new URL('../assets/CAP LOGO.png', import.meta.url).href;
const bgLogin = new URL('../assets/vitals/BG_LOGIN.png', import.meta.url).href;

export default function LoginPage({ onLoginSuccess, notice = '' }) {
  const [email, setEmail] = useState(getRememberedEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // STEP 1 OF LOGIN: CHECK EMAIL + PASSWORD WITH THE BACKEND, WHICH EMAILS A 6-DIGIT CODE
  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      const result = await adminLogin(cleanEmail, password);
      setRememberedEmail(rememberMe ? cleanEmail : '');
      setPassword('');
      if (onLoginSuccess) {
        onLoginSuccess({
          pendingToken: result.pendingToken,
          email: cleanEmail,
          codeValidMinutes: result.codeValidMinutes,
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-white font-sans">
      {/* LEFT PANEL: DARK GREEN BRAND & MAP VISUAL */}
      <div className="relative overflow-hidden bg-[#041a10] text-white flex flex-col justify-between p-8 sm:p-12 lg:p-14">
        {/* Background Image */}
        <img
          src={bgLogin}
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover object-center opacity-75"
        />
        {/* Dark Green Color Tint to Match Reference Hue */}
        <div className="pointer-events-none absolute inset-0 bg-[#041a10]/30 mix-blend-color" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#041a10]/45 via-transparent to-[#041a10]/55" />

        {/* TOP BRAND HEADER */}
        <div className="relative z-10 flex items-center gap-4">
          <img
            src={capLogo}
            alt="CAPartner Logo"
            className="h-16 w-16 sm:h-[72px] sm:w-[72px] object-contain drop-shadow-md"
          />
          <div>
            <div className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
              CAPartner
            </div>
            <div className="mt-0.5 text-xs sm:text-sm font-medium tracking-[0.22em] text-[#b4d6c4] uppercase">
              PSTMD MONITORING
            </div>
          </div>
        </div>

        {/* CENTER HERO & FEATURE LIST */}
        <div className="relative z-10 my-12 max-w-md">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
            Clarity for Every Shift.
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#b4d6c4] leading-relaxed">
            A centralized view of enforcer safety, device status, and deployment coverage.
          </p>

          <div className="mt-8 space-y-5">
            {/* Feature 1 */}
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#2c7a56]/55 bg-[#0d3f29]/75 text-white backdrop-blur-sm">
                <Icon icon="mdi:heart-pulse" width="22" height="22" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Health and Movement Monitoring
                </h3>
                <p className="mt-0.5 text-xs text-[#9bc4b0]">
                  Track heart rate, temperature, and activity.
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#2c7a56]/55 bg-[#0d3f29]/75 text-white backdrop-blur-sm">
                <Icon icon="mdi:map-marker-outline" width="22" height="22" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Enforcer Location Tracking
                </h3>
                <p className="mt-0.5 text-xs text-[#9bc4b0]">
                  Know where your team is, anytime.
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#2c7a56]/55 bg-[#0d3f29]/75 text-white backdrop-blur-sm">
                <Icon icon="mdi:bell-outline" width="22" height="22" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Alerts and Device Connectivity
                </h3>
                <p className="mt-0.5 text-xs text-[#9bc4b0]">
                  Get notified when it matters.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM TAGLINE */}
        <div className="relative z-10 flex items-center gap-3 text-[10px] font-semibold tracking-[0.18em] text-[#8bb3a0] uppercase">
          <span className="inline-block h-[2px] w-7 bg-[#248a5b]" />
          <span>PSTMD • SAFER COMMUNITIES • STRONGER OPERATIONS</span>
        </div>
      </div>

      {/* RIGHT PANEL: WHITE LOGIN FORM */}
      <div className="flex flex-col justify-center items-center px-6 py-12 sm:px-12 bg-white">
        <div className="w-full max-w-[390px]">
          {/* Eyebrow */}
          <div className="flex items-center gap-2.5 text-[11px] font-bold tracking-[0.16em] text-[#0d3b26] uppercase">
            <span className="inline-block h-[2px] w-4 bg-[#0d3b26]" />
            <span>SECURE ACCESS</span>
          </div>

          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            Welcome back
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            Sign in to access the PSTMD command center.
          </p>

          <form onSubmit={handleSubmit} noValidate autoComplete="off" className="mt-8 space-y-5">
            {/* INFO MESSAGE */}
            {notice && !error && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                {notice}
              </div>
            )}

            {/* ERROR MESSAGE */}
            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                <Icon icon="mdi:alert-circle" width="16" height="16" className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* EMAIL INPUT */}
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Admin Email
              </label>
              <div className="relative flex items-center">
                <Icon
                  icon="mdi:account-outline"
                  width="18"
                  height="18"
                  className="pointer-events-none absolute left-3.5 text-slate-400"
                />
                <input
                  id="admin-email"
                  name="cap_admin_email"
                  type="email"
                  autoComplete="off"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#0d3b26] focus:outline-none focus:ring-2 focus:ring-[#0d3b26]/20 [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#ffffff] [&:-webkit-autofill]:[-webkit-text-fill-color:#0f172a]"
                />
              </div>
            </div>

            {/* PASSWORD INPUT */}
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <Icon
                  icon="mdi:lock-outline"
                  width="18"
                  height="18"
                  className="pointer-events-none absolute left-3.5 text-slate-400"
                />
                <input
                  id="admin-password"
                  name="cap_admin_password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#0d3b26] focus:outline-none focus:ring-2 focus:ring-[#0d3b26]/20 [&:-webkit-autofill]:shadow-[inset_0_0_0_1000px_#ffffff] [&:-webkit-autofill]:[-webkit-text-fill-color:#0f172a]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 text-slate-400 hover:text-[#0d3b26] focus:outline-none cursor-pointer"
                >
                  <Icon
                    icon={showPassword ? 'mdi:eye-off-outline' : 'mdi:eye-outline'}
                    width="18"
                    height="18"
                  />
                </button>
              </div>
            </div>

            {/* REMEMBER ME */}
            <div className="flex items-center">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-[#0d3b26] text-[#0d3b26] focus:ring-[#0d3b26] cursor-pointer"
                />
                <span>Remember me</span>
              </label>
            </div>

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-[#0d3b26] py-3 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#134e33] focus:outline-none focus:ring-2 focus:ring-[#0d3b26] focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>{isSubmitting ? 'Sending code...' : 'Sign In'}</span>
              {!isSubmitting && <Icon icon="mdi:chevron-right" width="18" height="18" />}
            </button>
          </form>

          {/* SECURITY FOOTER */}
          <p className="mt-8 text-center text-[11px] text-slate-400">
            Protected by PSTMD security protocols • 2-step verification required
          </p>
        </div>
      </div>
    </div>
  );
}