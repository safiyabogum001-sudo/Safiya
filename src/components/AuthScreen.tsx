import { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import type { ThemeMode } from '../utils/storage';
import {
  isValidEmail,
  mapAuthErrorMessage,
  validateLoginInput,
  validateRegisterInput,
} from '../utils/authValidation';

interface AuthScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

type AuthMode = 'login' | 'register' | 'reset';

export function AuthScreen({ theme, onToggleTheme }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMsg(null);
    setNoticeMsg(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateLoginInput(email, password);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }
    setErrorMsg(null);
    setNoticeMsg(null);
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateRegisterInput(email, password, confirmPassword);
    if (validationErr) {
      setErrorMsg(validationErr);
      return;
    }
    setErrorMsg(null);
    setNoticeMsg(null);
    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const trimmedName = name.trim().slice(0, 32);
      if (trimmedName) {
        try {
          await updateProfile(cred.user, { displayName: trimmedName });
        } catch {
          // Optional profile display name update
        }
      }
      try {
        await sendEmailVerification(cred.user);
      } catch {
        // User can resend verification from VerifyEmailScreen
      }
    } catch (err) {
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setErrorMsg('Enter the valid email address linked to your account.');
      return;
    }
    setErrorMsg(null);
    setNoticeMsg(null);
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setNoticeMsg(
        `Reset email requested for ${email.trim()}. Check Inbox & Spam. If you originally logged in with Google or haven't enabled Email/Password in Firebase Console yet, tap "Continue with Google" below and set a login password inside Personal.`
      );
    } catch (err) {
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setNoticeMsg(null);
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#55b9f3] text-[#06223b] transition-colors dark:bg-[#0e2336] dark:text-[#eaf6ff]">
      <header className="flex h-16 items-center justify-between px-4 sm:px-8">
        <div className="flex items-center overflow-hidden rounded-xl border border-[#55b9f3]/35 bg-[#081827] px-2.5 py-1 shadow-sm">
          <img
            src={`${import.meta.env.BASE_URL}branding/alosh132-header-logo.png`}
            alt="Browser Alosh132 Web"
            className="h-8 w-auto object-contain sm:h-9"
          />
        </div>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="btn-3d btn-3d-surface inline-flex min-h-[40px] cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-4 py-1.5 text-xs font-bold"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-[#ffea00]" aria-hidden="true" />
              <span>Light</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-[#082947]" aria-hidden="true" />
              <span>Dark</span>
            </>
          )}
        </button>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-6 sm:px-6">
        <section
          aria-labelledby="auth-heading"
          className="neu-board w-full max-w-md rounded-[32px] p-6 sm:p-9"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#082947]/20 bg-[#081827] p-1.5 shadow-md dark:border-[#55b9f3]/30">
              <img
                src={`${import.meta.env.BASE_URL}apple-touch-icon.png`}
                alt="ALS Browser Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h1
                id="auth-heading"
                className="font-display text-2xl font-bold tracking-tight text-[#06223b] sm:text-3xl dark:text-[#eaf6ff]"
              >
                Browser <span className="text-[#0c3b61] dark:text-[#55b9f3]">Alosh132</span>
              </h1>
              <p className="mt-0.5 text-xs font-bold text-[#0c3b61] dark:text-[#9bc4e2]">
                100% Free Forever · Sign in right inside the app
              </p>
            </div>
          </div>

          {mode !== 'reset' && (
            <div
              role="tablist"
              aria-label="Account mode"
              className="tray-3d mt-6 grid grid-cols-2 gap-1.5 rounded-2xl p-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
                className={`btn-3d min-h-[40px] cursor-pointer rounded-xl text-xs font-bold ${
                  mode === 'login' ? 'btn-3d-segment-active' : 'btn-3d-segment-idle'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
                className={`btn-3d min-h-[40px] cursor-pointer rounded-xl text-xs font-bold ${
                  mode === 'register' ? 'btn-3d-segment-active' : 'btn-3d-segment-idle'
                }`}
              >
                Register
              </button>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} noValidate className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
                >
                  Email
                </label>
                <div className="relative mt-1.5">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#0c3b61] dark:text-[#9bc4e2]"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="you@gmail.com"
                    autoComplete="email"
                    className="input-recessed h-11 w-full rounded-xl pr-3.5 pl-10 text-sm font-semibold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="cursor-pointer text-[11px] font-bold text-[#0c3b61] hover:underline dark:text-[#55b9f3]"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative mt-1.5">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#0c3b61] dark:text-[#9bc4e2]"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="input-recessed h-11 w-full rounded-xl pr-11 pl-10 text-sm font-semibold focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="btn-press absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#0c3b61] dark:text-[#9bc4e2]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="rounded-xl bg-[#991b1b]/12 px-3.5 py-2.5 text-xs leading-relaxed font-bold text-[#991b1b] dark:bg-red-950/50 dark:text-red-200"
                >
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="btn-3d btn-3d-primary min-h-[48px] w-full cursor-pointer rounded-2xl px-6 text-sm font-bold"
              >
                {busy ? 'Signing in...' : 'Sign In Inside Alosh Web'}
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} noValidate className="mt-5 space-y-3.5">
              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
                >
                  Your Name <span className="font-normal opacity-75">(optional)</span>
                </label>
                <input
                  id="reg-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={32}
                  placeholder="e.g. Alosh"
                  autoComplete="name"
                  className="input-recessed mt-1.5 h-11 w-full rounded-xl px-3.5 text-sm font-semibold focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
                >
                  Email
                </label>
                <div className="relative mt-1.5">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#0c3b61] dark:text-[#9bc4e2]"
                    aria-hidden="true"
                  />
                  <input
                    id="reg-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="you@gmail.com"
                    autoComplete="email"
                    className="input-recessed h-11 w-full rounded-xl pr-3.5 pl-10 text-sm font-semibold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
                >
                  Password
                </label>
                <div className="relative mt-1.5">
                  <KeyRound
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#0c3b61] dark:text-[#9bc4e2]"
                    aria-hidden="true"
                  />
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                    className="input-recessed h-11 w-full rounded-xl pr-11 pl-10 text-sm font-semibold focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="btn-press absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#0c3b61] dark:text-[#9bc4e2]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-confirm"
                  className="block text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]"
                >
                  Confirm Password
                </label>
                <input
                  id="reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  className="input-recessed mt-1.5 h-11 w-full rounded-xl px-3.5 text-sm font-semibold focus:outline-none"
                />
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="rounded-xl bg-[#991b1b]/12 px-3.5 py-2.5 text-xs leading-relaxed font-bold text-[#991b1b] dark:bg-red-950/50 dark:text-red-200"
                >
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="btn-3d btn-3d-primary min-h-[48px] w-full cursor-pointer rounded-2xl px-6 text-sm font-bold"
              >
                {busy ? 'Creating account...' : 'Create Free Account'}
              </button>
            </form>
          )}

          {mode === 'reset' && (
            <form onSubmit={handleReset} noValidate className="mt-6 space-y-4">
              <div>
                <h2 className="font-display text-lg font-bold text-[#06223b] dark:text-[#eaf6ff]">
                  Reset your password
                </h2>
                <p className="mt-1 text-xs font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                  Enter your account email and we will send a secure reset link.
                </p>
              </div>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#0c3b61] dark:text-[#9bc4e2]"
                  aria-hidden="true"
                />
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="you@gmail.com"
                  aria-label="Account email"
                  autoComplete="email"
                  className="input-recessed h-11 w-full rounded-xl pr-3.5 pl-10 text-sm font-semibold focus:outline-none"
                />
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="rounded-xl bg-[#991b1b]/12 px-3.5 py-2.5 text-xs leading-relaxed font-bold text-[#991b1b] dark:bg-red-950/50 dark:text-red-200"
                >
                  {errorMsg}
                </p>
              )}
              {noticeMsg && (
                <p
                  role="status"
                  className="rounded-xl bg-[#082947]/10 px-3.5 py-2.5 text-xs leading-relaxed font-bold text-[#06223b] dark:bg-[#55b9f3]/15 dark:text-[#eaf6ff]"
                >
                  {noticeMsg}
                </p>
              )}

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="btn-3d btn-3d-surface min-h-[44px] cursor-pointer rounded-xl px-4 text-xs font-bold"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="btn-3d btn-3d-primary min-h-[44px] flex-1 cursor-pointer rounded-xl px-5 text-xs font-bold"
                >
                  {busy ? 'Sending...' : 'Send Reset Link'}
                </button>
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="btn-3d btn-3d-surface flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold"
              >
                <span>Or Continue with Google Instead</span>
              </button>
            </form>
          )}

          {mode !== 'reset' && (
            <>
              <div className="my-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-[#06223b]/15 dark:bg-[#eaf6ff]/12" />
                <span className="text-[11px] font-bold text-[#0c3b61] dark:text-[#9bc4e2]">
                  or quick Google login
                </span>
                <span className="h-px flex-1 bg-[#06223b]/15 dark:bg-[#eaf6ff]/12" />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={busy}
                className="btn-3d btn-3d-surface flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-5 text-xs font-bold"
              >
                <svg
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M12.24 10.285V14.4h6.806c-.275 1.765-2.056 5.174-6.806 5.174-4.095 0-7.439-3.389-7.439-7.574s3.345-7.574 7.439-7.574c2.33 0 3.891.989 4.785 1.849l3.254-3.138C18.189 1.186 15.479 0 12.24 0c-6.635 0-12 5.365-12 12s5.365 12 12 12c6.926 0 11.52-4.869 11.52-11.726 0-.788-.085-1.39-.189-1.989H12.24z" />
                </svg>
                <span>Continue with Google</span>
              </button>
              <p className="mt-2.5 text-center text-[11px] leading-relaxed font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
                Google requires its own verified pop-up window for your safety so Alosh Web never sees your Google password.
              </p>
            </>
          )}

          <p className="mt-5 border-t border-[#06223b]/15 pt-4 text-center text-[11px] font-semibold text-[#0c3b61] dark:border-[#eaf6ff]/12 dark:text-[#9bc4e2]">
            Works smoothly on Chrome, Brave &amp; mobile · Owner-only private data
          </p>
        </section>
      </main>

      <footer className="py-4 text-center text-xs font-bold text-[#06223b] dark:text-[#9bc4e2]">
        Powered by Alosh132.CEO
      </footer>
    </div>
  );
}
