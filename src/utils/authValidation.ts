export const AUTH_MIN_PASSWORD_LENGTH = 6;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(raw: string): boolean {
  const clean = raw.trim();
  return clean.length >= 5 && clean.length <= 254 && EMAIL_PATTERN.test(clean);
}

export function validateLoginInput(email: string, password: string): string | null {
  if (!email.trim()) return 'Enter your email address.';
  if (!isValidEmail(email)) return 'Enter a valid email address.';
  if (!password) return 'Enter your password.';
  return null;
}

export function validateRegisterInput(
  email: string,
  password: string,
  confirmPassword: string
): string | null {
  if (!email.trim()) return 'Enter your email address.';
  if (!isValidEmail(email)) return 'Enter a valid email address.';
  if (!password) return 'Create a password.';
  if (password.length < AUTH_MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${AUTH_MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password !== confirmPassword) {
    return 'Password and Confirm Password do not match.';
  }
  return null;
}

export function mapAuthErrorMessage(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const msg = err instanceof Error ? err.message : '';
  const combined = `${code} ${msg}`;

  if (combined.includes('auth/operation-not-allowed')) {
    return 'Email & Password sign-in is not turned on in Firebase Console yet. Enable Email/Password under Authentication → Sign-in method, or use Continue with Google below.';
  }
  if (combined.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Switch to Login instead.';
  }
  if (
    combined.includes('auth/invalid-credential') ||
    combined.includes('auth/wrong-password') ||
    combined.includes('auth/user-not-found')
  ) {
    return 'Incorrect email or password, or this account only uses Google Sign-In. Try Continue with Google or Register.';
  }
  if (combined.includes('auth/invalid-email') || combined.includes('auth/missing-email')) {
    return 'That email address does not look valid.';
  }
  if (combined.includes('auth/weak-password')) {
    return 'Choose a stronger password (at least 6 characters).';
  }
  if (combined.includes('auth/requires-recent-login')) {
    return 'For security, please Sign Out and sign back in, then try updating your password again.';
  }
  if (combined.includes('auth/provider-already-linked')) {
    return 'A password is already linked to this account.';
  }
  if (combined.includes('auth/too-many-requests')) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  if (combined.includes('auth/network-request-failed')) {
    return 'Network error. Check your internet connection and try again.';
  }
  if (combined.includes('auth/popup-closed-by-user')) {
    return 'Google sign-in was closed before finishing.';
  }
  if (combined.includes('auth/popup-blocked')) {
    return 'Pop-up blocked by browser (check Chrome/Brave shield settings) or use Email Login above.';
  }
  if (
    combined.includes('auth/unauthorized-domain') ||
    combined.includes('auth/unauthorized-continue-uri') ||
    combined.includes('auth/invalid-continue-uri')
  ) {
    return 'This app domain is not authorized in Firebase Auth settings yet. Check Authorized Domains in Firebase Console.';
  }
  return code
    ? `Could not complete request (${code}). Please try again.`
    : 'Could not complete request right now. Please try again.';
}
