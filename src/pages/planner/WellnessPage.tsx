import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Droplets, HeartPulse, Loader2, Trash2 } from 'lucide-react';
import {
  deleteWellnessLog,
  getWellnessLogByDate,
  listWellnessLogs,
  upsertWellnessLog,
  type WellnessLog,
} from '@backend/index';
import { formatShortDate, getTodayDateString } from '../../lib/dateUtils';
import { ModuleHeader } from '../../components/planner/ui/ModuleHeader';
import { SectionCard, SummaryStrip } from '../../components/planner/ui/SectionCard';

const MOODS = ['Great', 'Calm', 'Focused', 'Tired', 'Stressed', 'Low'];
const WATER_GLASSES = 8;

export function WellnessPage() {
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [waterGlasses, setWaterGlasses] = useState(0);
  const [sleepHours, setSleepHours] = useState('');
  const [mood, setMood] = useState('');
  const [workoutSummary, setWorkoutSummary] = useState('');
  const [mealNotes, setMealNotes] = useState('');
  const [wellnessNotes, setWellnessNotes] = useState('');

  const [history, setHistory] = useState<WellnessLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSavedNotice(false);
    try {
      const [dayLog, recent] = await Promise.all([
        getWellnessLogByDate(selectedDate),
        listWellnessLogs(),
      ]);
      setWaterGlasses(dayLog?.water_glasses ?? 0);
      setSleepHours(dayLog?.sleep_hours !== null && dayLog?.sleep_hours !== undefined ? String(dayLog.sleep_hours) : '');
      setMood(dayLog?.mood ?? '');
      setWorkoutSummary(dayLog?.workout_summary ?? '');
      setMealNotes(dayLog?.meal_notes ?? '');
      setWellnessNotes(dayLog?.wellness_notes ?? '');
      setHistory(recent.slice(0, 10));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load wellness logs.');
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function quickSave(patch: Partial<{ water_glasses: number; mood: string | null }>) {
    setSavedNotice(false);
    try {
      const saved = await upsertWellnessLog(selectedDate, patch);
      setHistory((prev) => {
        const rest = prev.filter((item) => item.id !== saved.id);
        return [saved, ...rest].sort((a, b) => b.log_date.localeCompare(a.log_date)).slice(0, 10);
      });
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save wellness check-in.');
    }
  }

  function handleTapWater(num: number) {
    const next = waterGlasses === num ? num - 1 : num;
    const clamped = Math.max(0, next);
    setWaterGlasses(clamped);
    void quickSave({ water_glasses: clamped });
  }

  function handleTapMood(nextMood: string) {
    const resolved = mood === nextMood ? '' : nextMood;
    setMood(resolved);
    void quickSave({ mood: resolved || null });
  }

  async function handleSaveForm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      const saved = await upsertWellnessLog(selectedDate, {
        water_glasses: waterGlasses,
        sleep_hours: sleepHours.trim() ? Number(sleepHours) : null,
        mood: mood || null,
        workout_summary: workoutSummary.trim() || null,
        meal_notes: mealNotes.trim() || null,
        wellness_notes: wellnessNotes.trim() || null,
      });
      setHistory((prev) => {
        const rest = prev.filter((item) => item.id !== saved.id);
        return [saved, ...rest].sort((a, b) => b.log_date.localeCompare(a.log_date)).slice(0, 10);
      });
      setSavedNotice(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save wellness log.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setHistory((prev) => prev.filter((h) => h.id !== id));
    try {
      await deleteWellnessLog(id);
    } catch (err) {
      void loadData();
      setError(err instanceof Error ? err.message : 'Unable to delete log.');
    }
  }

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon={<HeartPulse className="h-5 w-5" />}
        title="Health & Wellness"
        subtitle="Track water, sleep, mood, workouts, and daily energy in seconds."
        rightSlot={
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
        }
      />

      <SummaryStrip
        items={[
          { label: 'Water', value: `${waterGlasses}/${WATER_GLASSES} gl`, accent: true },
          { label: 'Sleep', value: sleepHours ? `${sleepHours}h` : '—' },
          { label: 'Mood', value: mood || 'Not set' },
        ]}
      />

      {error ? (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger-text)]">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-[var(--text-muted)] gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
          <span className="text-sm">Loading wellness log…</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-5">
            <SectionCard title="Hydration & Mood" subtitle="Tap to save instantly">
              <div className="space-y-4">
                <div className="grid grid-cols-8 gap-1.5">
                  {Array.from({ length: WATER_GLASSES }, (_, idx) => idx + 1).map((num) => {
                    const filled = waterGlasses >= num;
                    return (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handleTapWater(num)}
                        aria-label={`Set water to ${num} glasses`}
                        className={`flex h-12 items-center justify-center rounded-xl border transition active:scale-90 cursor-pointer ${
                          filled
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                            : 'border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-soft)] hover:border-[var(--accent)]'
                        }`}
                      >
                        <Droplets className="h-4 w-4" />
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-2">
                  {MOODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => handleTapMood(m)}
                      className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition active:scale-95 cursor-pointer ${
                        mood === m
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                          : 'border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)] hover:border-[var(--accent)]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </SectionCard>

            <SectionCard title="Sleep, Movement & Meals">
              <form onSubmit={handleSaveForm} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-muted)] block">
                      Sleep hours
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={24}
                      value={sleepHours}
                      onChange={(e) => setSleepHours(e.target.value)}
                      placeholder="7.5"
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-muted)] block">
                      Workout summary
                    </label>
                    <input
                      type="text"
                      value={workoutSummary}
                      onChange={(e) => setWorkoutSummary(e.target.value)}
                      placeholder="30-min walk, yoga…"
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--text-muted)] block">
                    Meal notes
                  </label>
                  <textarea
                    rows={2}
                    value={mealNotes}
                    onChange={(e) => setMealNotes(e.target.value)}
                    placeholder="What nourished you today…"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--text-muted)] block">
                    Notes
                  </label>
                  <textarea
                    rows={2}
                    value={wellnessNotes}
                    onChange={(e) => setWellnessNotes(e.target.value)}
                    placeholder="Energy, reflections…"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  {savedNotice ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)]">
                      <CheckCircle2 className="h-4 w-4" /> Saved
                    </span>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Save Details
                  </button>
                </div>
              </form>
            </SectionCard>
          </div>

          <SectionCard className="lg:col-span-5" title="Recent History">
            {history.length === 0 ? (
              <p className="py-8 text-center text-sm text-[var(--text-soft)]">
                No recent logs yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {history.map((log) => (
                  <li key={log.id} className="py-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedDate(log.log_date)}
                      className="text-left min-w-0 cursor-pointer"
                    >
                      <p className="text-sm font-medium text-[var(--text)]">
                        {formatShortDate(log.log_date)}
                      </p>
                      <p className="text-xs text-[var(--text-soft)]">
                        {log.water_glasses} gl
                        {log.sleep_hours !== null ? ` · ${log.sleep_hours}h sleep` : ''}
                        {log.mood ? ` · ${log.mood}` : ''}
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(log.id)}
                      className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      )}
    </div>
  );
}
