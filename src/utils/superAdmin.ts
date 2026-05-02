/**
 * Check if an email belongs to a super admin.
 * Uses the SUPER_ADMIN_EMAILS environment variable (comma-separated).
 */
export function isSuperAdmin(email: string | undefined | null): boolean {
  if (!email) return false
  const adminEmails = (process.env.SUPER_ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
  return adminEmails.includes(email.toLowerCase())
}
