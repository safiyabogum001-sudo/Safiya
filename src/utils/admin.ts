export const DEFAULT_ADMIN_EMAIL = 'mdsabuj13201@gmail.com';

export function isAdminAccount(
  email?: string | null,
  designatedAdminEmail?: string | null
): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (normalized === DEFAULT_ADMIN_EMAIL) return true;
  if (designatedAdminEmail && normalized === designatedAdminEmail.trim().toLowerCase()) {
    return true;
  }
  return false;
}
