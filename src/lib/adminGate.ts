const ADMIN_VERIFIED_KEY = 'plannora_admin_verified';

export function isAdminGateVerified(userId: string | null | undefined): boolean {
  if (!userId) return false;
  try {
    return sessionStorage.getItem(ADMIN_VERIFIED_KEY) === userId;
  } catch {
    return false;
  }
}

export function setAdminGateVerified(userId: string): void {
  try {
    sessionStorage.setItem(ADMIN_VERIFIED_KEY, userId);
  } catch {
    // Ignore storage errors
  }
}

export function clearAdminGateVerified(): void {
  try {
    sessionStorage.removeItem(ADMIN_VERIFIED_KEY);
  } catch {
    // Ignore storage errors
  }
}
