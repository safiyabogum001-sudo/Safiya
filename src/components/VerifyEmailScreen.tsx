import { useState } from 'react';
import { sendEmailVerification, type User } from 'firebase/auth';
import { LogOut, MailCheck, Moon, RefreshCw, Sun } from 'lucide-react';
import type { ThemeMode } from '../utils/storage';

interface VerifyEmailScreenProps {
  user: User;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onVerified: () => Promise<void>;
  onSignOut: () => void;
}

export function VerifyEmailScreen({
  user,
  theme,
  onToggleTheme,
  onVerified,
  onSignOut,
}: VerifyEmailScreenProps) {
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCheckVerified = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await user.reload();
      if (user.emailVerified) {
        await user.getIdToken(true);
        await onVerified();
      } else {
        setErrorMsg('Your email is not verified yet. Open the link we sent to your inbox, then tap again.');
      }
    } catch {
      setErrorMsg('Could not check verification right now. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleResend = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await sendEmailVerification(user);
      setStatusMsg('Verification email sent again. Please check Inbox and Spam.');
    } catch {
      setErrorMsg('Please wait a moment before requesting another verification email.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#55b9f3] text-[#06223b] transition-colors dark:bg-[#0e2336] dark:text-[#eaf6ff]">
      <header className="flex h-16 items-center justify-between px-4 sm:px-8">
        <div className="font-display text-xl font-bold tracking-tight text-[#06223b] dark:text-[#eaf6ff]">
          Alosh <span className="text-[#0c3b61] dark:text-[#55b9f3]">Web</span>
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

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6">
        <section
          aria-labelledby="verify-heading"
          className="neu-board w-full max-w-md rounded-[32px] p-7 text-center sm:p-9"
        >
          <div className="glyph-3d mx-auto flex h-14 w-14 items-center justify-center rounded-2xl">
            <MailCheck className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1
            id="verify-heading"
            className="font-display mt-5 text-2xl font-bold text-[#06223b] dark:text-[#eaf6ff]"
          >
            Verify Your Email
          </h1>
          <p className="mt-2 text-xs leading-relaxed font-medium text-[#0c3b61] dark:text-[#9bc4e2]">
            To keep your account owner-only and block fake sign-ups, open the verification link we sent to:
          </p>
          <p className="mt-2 truncate font-mono text-xs font-bold text-[#06223b] dark:text-[#eaf6ff]">
            {user.email}
          </p>

          {errorMsg && (
            <p
              role="alert"
              className="mt-4 rounded-xl bg-[#991b1b]/12 px-3.5 py-2.5 text-xs font-bold text-[#991b1b] dark:bg-red-950/50 dark:text-red-200"
            >
              {errorMsg}
            </p>
          )}
          {statusMsg && (
            <p
              role="status"
              className="mt-4 rounded-xl bg-[#082947]/10 px-3.5 py-2.5 text-xs font-bold text-[#06223b] dark:bg-[#55b9f3]/15 dark:text-[#eaf6ff]"
            >
              {statusMsg}
            </p>
          )}

          <div className="mt-6 space-y-2.5">
            <button
              type="button"
              onClick={handleCheckVerified}
              disabled={busy}
              className="btn-3d btn-3d-primary inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>{busy ? 'Checking...' : "I've Verified — Continue"}</span>
            </button>

            <button
              type="button"
              onClick={handleResend}
              disabled={busy}
              className="btn-3d btn-3d-surface min-h-[42px] w-full cursor-pointer rounded-xl px-4 text-xs font-bold"
            >
              Resend Verification Email
            </button>
          </div>

          <div className="mt-6 border-t border-[#06223b]/15 pt-4 dark:border-[#eaf6ff]/12">
            <button
              type="button"
              onClick={onSignOut}
              className="btn-press inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[#06223b] hover:underline dark:text-[#eaf6ff]"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Use a different account</span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
