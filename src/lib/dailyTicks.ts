const STORAGE_PREFIX = 'plannora_daily_ticks_';

function getKey(scope: string, dateStr: string): string {
  return `${STORAGE_PREFIX}${scope}_${dateStr}`;
}

export function loadDailyTickSet(scope: string, dateStr: string): Set<string> {
  try {
    const raw = localStorage.getItem(getKey(scope, dateStr));
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((item): item is string => typeof item === 'string'));
    }
    return new Set();
  } catch {
    return new Set();
  }
}

export function saveDailyTickSet(scope: string, dateStr: string, ids: Set<string>): void {
  try {
    localStorage.setItem(getKey(scope, dateStr), JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearDailyTickSet(scope: string, dateStr: string): void {
  try {
    localStorage.removeItem(getKey(scope, dateStr));
  } catch {
    // Ignore storage errors
  }
}
