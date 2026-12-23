import type { HabitLog } from '@backend/index';
import { addDaysToDateString } from './dateUtils';

export type TickState = 'empty' | 'done' | 'missed';
export type TickVisualState = TickState | 'auto-missed';

export const DAILY_STICKERS = [
  { id: 'great', label: 'Great Day', emoji: '✨' },
  { id: 'productive', label: 'Productive', emoji: '🔥' },
  { id: 'self-care', label: 'Self-Care', emoji: '🌸' },
  { id: 'low-energy', label: 'Low Energy', emoji: '😴' },
] as const;

const DAILY_QUOTES: readonly string[] = [
  'Small quiet steps still move the entire day forward.',
  'Consistency beats intensity every single week.',
  'A clear page makes room for a clearer mind.',
  'Protect your peace the way you protect your calendar.',
  'Show up softly today; progress does not need to shout.',
  'What you repeat daily shapes who you become.',
  'Finish one meaningful thing before chasing three new ones.',
  'Rest is not falling behind; it is part of the rhythm.',
  'Today is a fresh sheet — leave yesterday’s weight there.',
  'Tiny habits compound into effortless routines.',
  'Focus on what is in front of you, one tick at a time.',
  'Clarity comes from writing things down, not holding them in.',
  'Be proud of the effort you gave on ordinary days.',
  'Your future self will thank you for taking care of today.',
  'Slow mornings build steady afternoons.',
  'Done with calm beats rushed with perfection.',
  'Keep promises to yourself, especially the small ones.',
  'Notice one good thing before the day closes.',
  'Energy flows where intention goes.',
  'You do not have to do everything today — just what matters.',
  'A gentle routine is stronger than fleeting motivation.',
  'Write it down, check it off, let it go.',
  'Every missed day is just a pause, never the end.',
  'Simplicity is the quietest form of luxury.',
  'Take a deep breath and begin with the easiest step.',
  'Good days are built from honest, unhurried hours.',
  'Hydrate, pause, and give yourself credit for showing up.',
  'Order in your notebook brings calm to your mind.',
  'Let today be lighter than yesterday.',
  'Discipline feels softer when paired with kindness.',
  'Celebrate the small checkmarks — they add up.',
  'Start where you are, with what you have, right now.',
];

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors
  }
}

function safeRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage errors
  }
}

function missedKey(userId: string, date: string, itemKey: string): string {
  return `plannora_missed_${userId}_${date}_${itemKey}`;
}

function clearedKey(userId: string, date: string, itemKey: string): string {
  return `plannora_cleared_${userId}_${date}_${itemKey}`;
}

export function isItemMissed(userId: string, date: string, itemKey: string): boolean {
  return safeGet(missedKey(userId, date, itemKey)) === '1';
}

export function setItemMissed(
  userId: string,
  date: string,
  itemKey: string,
  missed: boolean
): void {
  if (missed) {
    safeSet(missedKey(userId, date, itemKey), '1');
    safeRemove(clearedKey(userId, date, itemKey));
  } else {
    safeRemove(missedKey(userId, date, itemKey));
  }
}

export function isItemCleared(userId: string, date: string, itemKey: string): boolean {
  return safeGet(clearedKey(userId, date, itemKey)) === '1';
}

export function setItemCleared(
  userId: string,
  date: string,
  itemKey: string,
  cleared: boolean
): void {
  if (cleared) {
    safeSet(clearedKey(userId, date, itemKey), '1');
    safeRemove(missedKey(userId, date, itemKey));
  } else {
    safeRemove(clearedKey(userId, date, itemKey));
  }
}

/**
 * Cycles through bullet-journal states: empty -> done -> missed -> empty.
 */
export function nextTickState(current: TickState): TickState {
  if (current === 'empty') return 'done';
  if (current === 'done') return 'missed';
  return 'empty';
}

/**
 * Resolves the visual state, showing a faint `auto-missed` cross on past dates
 * strictly before today when an item is neither done nor explicitly cleared.
 */
export function resolveVisualState(
  done: boolean,
  userId: string,
  date: string,
  today: string,
  itemKey: string
): TickVisualState {
  if (done) return 'done';
  if (isItemMissed(userId, date, itemKey)) return 'missed';
  if (date < today && !isItemCleared(userId, date, itemKey)) return 'auto-missed';
  return 'empty';
}

export function getDailySticker(userId: string, date: string): string | null {
  return safeGet(`plannora_sticker_${userId}_${date}`);
}

export function setDailySticker(userId: string, date: string, stickerId: string | null): void {
  const key = `plannora_sticker_${userId}_${date}`;
  if (stickerId) {
    safeSet(key, stickerId);
  } else {
    safeRemove(key);
  }
}

export function getDailyQuote(dateStr: string): string {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i += 1) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) | 0;
  }
  const index = Math.abs(hash) % DAILY_QUOTES.length;
  return DAILY_QUOTES[index] ?? DAILY_QUOTES[0] ?? '';
}

/**
 * Computes consecutive completed day streak ending at `todayStr`
 * (or yesterday if today isn't completed yet).
 */
export function computeHabitStreak(
  habitId: string,
  logs: HabitLog[],
  todayStr: string
): number {
  const doneDates = new Set(
    logs.filter((l) => l.habit_id === habitId && l.completed).map((l) => l.log_date)
  );

  let cursor = doneDates.has(todayStr) ? todayStr : addDaysToDateString(todayStr, -1);
  let streak = 0;
  while (doneDates.has(cursor)) {
    streak += 1;
    cursor = addDaysToDateString(cursor, -1);
  }
  return streak;
}

const SOUND_KEY = 'plannora_sound_enabled';

export function isSoundEnabled(): boolean {
  const stored = safeGet(SOUND_KEY);
  return stored === null ? true : stored === '1';
}

export function setSoundEnabled(enabled: boolean): void {
  safeSet(SOUND_KEY, enabled ? '1' : '0');
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    return new AudioCtx();
  } catch {
    return null;
  }
}

export function playTickSound(kind: TickState): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const now = ctx.currentTime;

    if (kind === 'done') {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.06);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    } else if (kind === 'missed') {
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.07);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    } else {
      osc.frequency.setValueAtTime(420, now);
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  } catch {
    // Ignore audio errors
  }
}

export function playPageFlipSound(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const duration = 0.09;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  } catch {
    // Ignore audio errors
  }
}
