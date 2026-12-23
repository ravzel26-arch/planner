import { useCallback, useEffect, useRef, useState, type FormEvent, type TouchEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  Loader2,
  Plus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  createTask,
  getWellnessLogByDate,
  listHabitLogs,
  listHabits,
  listSkincareRoutines,
  listTasks,
  toggleHabitLog,
  toggleTaskComplete,
  upsertWellnessLog,
  type Habit,
  type HabitLog,
  type SkincareRoutine,
  type SkincareRoutineType,
  type Task,
  type WellnessLog,
} from '@backend/index';
import { useAuth } from '../../context/AuthContext';
import { loadDailyTickSet, saveDailyTickSet } from '../../lib/dailyTicks';
import {
  addDaysToDateString,
  getTodayDateString,
  getWeekdayName,
} from '../../lib/dateUtils';
import {
  DAILY_STICKERS,
  computeHabitStreak,
  getDailyQuote,
  getDailySticker,
  isSoundEnabled,
  nextTickState,
  playPageFlipSound,
  playTickSound,
  resolveVisualState,
  setDailySticker,
  setItemCleared,
  setItemMissed,
  setSoundEnabled,
  type TickState,
} from '../../lib/notebookDelight';
import { ConfettiShower } from '../../components/planner/ui/ConfettiShower';
import { SegmentedToggle } from '../../components/planner/ui/SectionCard';
import { TickRow } from '../../components/planner/ui/TickRow';
import type { PlannerTheme } from '@backend/index';

const MOODS = ['Great', 'Calm', 'Focused', 'Tired', 'Low'];
const WATER_GLASS_COUNT = 8;

const INDEX_TABS = [
  { label: 'Tasks', to: '/planner/planning', color: '#7C2AE8' },
  { label: 'Habits', to: '/planner/goals-habits', color: '#8B3DFF' },
  { label: 'Care', to: '/planner/care', color: '#C85A7C' },
  { label: 'Wellness', to: '/planner/wellness', color: '#0EA5E9' },
  { label: 'Finance', to: '/planner/finance', color: '#F97316' },
];

type FlipDirection = 'next' | 'prev' | null;

function getDateParts(dateStr: string): { day: string; monthYear: string } {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return { day: dateStr, monthYear: '' };
  return {
    day: String(parsed.getDate()).padStart(2, '0'),
    monthYear: parsed.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
  };
}

export function TodayOverviewPage() {
  const { profile } = useAuth();
  const userId = profile?.id ?? 'anon';
  const today = getTodayDateString();

  const [selectedDate, setSelectedDate] = useState(today);
  const [flipDirection, setFlipDirection] = useState<FlipDirection>(null);
  const [flipKey, setFlipKey] = useState(0);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [, setTickRevision] = useState(0);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [recentHabitLogs, setRecentHabitLogs] = useState<HabitLog[]>([]);
  const [skincare, setSkincare] = useState<SkincareRoutine[]>([]);
  const [routineTab, setRoutineTab] = useState<SkincareRoutineType>('am');
  const [routineTicks, setRoutineTicks] = useState<Set<string>>(() =>
    loadDailyTickSet('skincare', today)
  );
  const [wellness, setWellness] = useState<WellnessLog | null>(null);
  const [dailyNote, setDailyNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const [stickerId, setStickerId] = useState<string | null>(() => getDailySticker(userId, today));

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [adding, setAdding] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [confettiIntensity, setConfettiIntensity] = useState<'mini' | 'full'>('full');

  const prevPctRef = useRef<number>(0);
  const touchStartX = useRef<number | null>(null);

  const loadDay = useCallback(
    async (dateStr: string) => {
      setLoading(true);
      setError(null);
      setNoteSaved(false);
      setRoutineTicks(loadDailyTickSet('skincare', dateStr));
      setStickerId(getDailySticker(userId, dateStr));

      const streakStart = addDaysToDateString(dateStr, -60);

      try {
        const [tasksData, habitsData, logsData, skincareData, wellnessData] = await Promise.all([
          listTasks({ includeArchived: false, dueDate: dateStr }),
          listHabits({ includeArchived: false }),
          listHabitLogs({ startDate: streakStart, endDate: dateStr }),
          listSkincareRoutines(),
          getWellnessLogByDate(dateStr),
        ]);
        setTasks(tasksData);
        setHabits(habitsData);
        setRecentHabitLogs(logsData);
        setSkincare(skincareData.filter((s) => s.is_active));
        setWellness(wellnessData);
        setDailyNote(wellnessData?.wellness_notes ?? '');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load this notebook page.');
      } finally {
        setLoading(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    void loadDay(selectedDate);
  }, [selectedDate, loadDay]);

  function bumpLocalTicks() {
    setTickRevision((r) => r + 1);
  }

  function flipToDate(nextDate: string, direction: FlipDirection) {
    if (!nextDate || nextDate === selectedDate) return;
    playPageFlipSound();
    setFlipDirection(direction);
    setFlipKey((k) => k + 1);
    setSelectedDate(nextDate);
  }

  function handlePrevDay() {
    flipToDate(addDaysToDateString(selectedDate, -1), 'prev');
  }

  function handleNextDay() {
    flipToDate(addDaysToDateString(selectedDate, 1), 'next');
  }

  function handleJumpToday() {
    if (selectedDate === today) return;
    flipToDate(today, selectedDate < today ? 'next' : 'prev');
  }

  function handleToggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
  }

  function handleTouchStart(e: TouchEvent<HTMLDivElement>) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: TouchEvent<HTMLDivElement>) {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 60) return;
    if (delta < 0) handleNextDay();
    else handlePrevDay();
  }

  async function handleQuickAddTask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;
    setAdding(true);
    try {
      const created = await createTask({ title, due_date: selectedDate, priority: 'medium' });
      setTasks((prev) => [created, ...prev]);
      setQuickTitle('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add task.');
    } finally {
      setAdding(false);
    }
  }

  async function handleCycleTask(task: Task) {
    const key = `task_${task.id}`;
    const visual = resolveVisualState(task.is_completed, userId, selectedDate, today, key);
    const current: TickState = visual === 'auto-missed' ? 'empty' : visual;
    const next = nextTickState(current);

    playTickSound(next);
    setItemMissed(userId, selectedDate, key, next === 'missed');
    setItemCleared(userId, selectedDate, key, next === 'empty');
    bumpLocalTicks();

    const shouldBeDone = next === 'done';
    if (shouldBeDone !== task.is_completed) {
      setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, is_completed: shouldBeDone } : t)));
      try {
        await toggleTaskComplete(task.id, shouldBeDone);
      } catch (err) {
        setTasks((prev) =>
          prev.map((t) => (t.id === task.id ? { ...t, is_completed: !shouldBeDone } : t))
        );
        setError(err instanceof Error ? err.message : 'Unable to update task.');
      }
    }
  }

  function isHabitDoneOn(habitId: string, dateStr: string): boolean {
    return recentHabitLogs.some(
      (l) => l.habit_id === habitId && l.log_date === dateStr && l.completed
    );
  }

  async function handleCycleHabit(habitId: string) {
    const key = `habit_${habitId}`;
    const done = isHabitDoneOn(habitId, selectedDate);
    const visual = resolveVisualState(done, userId, selectedDate, today, key);
    const current: TickState = visual === 'auto-missed' ? 'empty' : visual;
    const next = nextTickState(current);

    playTickSound(next);
    setItemMissed(userId, selectedDate, key, next === 'missed');
    setItemCleared(userId, selectedDate, key, next === 'empty');
    bumpLocalTicks();

    const shouldBeDone = next === 'done';
    if (shouldBeDone !== done) {
      if (shouldBeDone) {
        setRecentHabitLogs((prev) => [
          ...prev,
          {
            id: `temp-${habitId}-${selectedDate}`,
            habit_id: habitId,
            user_id: userId,
            log_date: selectedDate,
            completed: true,
            created_at: new Date().toISOString(),
          },
        ]);
      } else {
        setRecentHabitLogs((prev) =>
          prev.filter((l) => !(l.habit_id === habitId && l.log_date === selectedDate))
        );
      }
      try {
        const result = await toggleHabitLog(habitId, selectedDate);
        if (result) {
          setRecentHabitLogs((prev) => [
            ...prev.filter((l) => !(l.habit_id === habitId && l.log_date === selectedDate)),
            result,
          ]);
        } else {
          setRecentHabitLogs((prev) =>
            prev.filter((l) => !(l.habit_id === habitId && l.log_date === selectedDate))
          );
        }
      } catch (err) {
        void loadDay(selectedDate);
        setError(err instanceof Error ? err.message : 'Unable to update habit.');
      }
    }
  }

  function handleCycleRoutineStep(stepId: string) {
    const key = `skincare_${stepId}`;
    const done = routineTicks.has(stepId);
    const visual = resolveVisualState(done, userId, selectedDate, today, key);
    const current: TickState = visual === 'auto-missed' ? 'empty' : visual;
    const next = nextTickState(current);

    playTickSound(next);
    setItemMissed(userId, selectedDate, key, next === 'missed');
    setItemCleared(userId, selectedDate, key, next === 'empty');

    setRoutineTicks((prev) => {
      const updated = new Set(prev);
      if (next === 'done') updated.add(stepId);
      else updated.delete(stepId);
      saveDailyTickSet('skincare', selectedDate, updated);
      return updated;
    });
    bumpLocalTicks();
  }

  function handleSelectSticker(id: string) {
    const next = stickerId === id ? null : id;
    setStickerId(next);
    setDailySticker(userId, selectedDate, next);
    playTickSound(next ? 'done' : 'empty');
  }

  async function handleSetWater(glasses: number) {
    const nextWater = Math.max(0, wellness?.water_glasses === glasses ? glasses - 1 : glasses);
    playTickSound(nextWater > (wellness?.water_glasses ?? 0) ? 'done' : 'empty');
    setWellness((prev) =>
      prev
        ? { ...prev, water_glasses: nextWater }
        : {
            id: 'temp',
            user_id: userId,
            log_date: selectedDate,
            water_glasses: nextWater,
            sleep_hours: null,
            workout_summary: null,
            meal_notes: null,
            mood: null,
            wellness_notes: dailyNote || null,
            created_at: '',
            updated_at: '',
          }
    );
    try {
      const saved = await upsertWellnessLog(selectedDate, { water_glasses: nextWater });
      setWellness(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save water intake.');
    }
  }

  async function handleSetMood(nextMood: string) {
    const resolved = wellness?.mood === nextMood ? null : nextMood;
    playTickSound(resolved ? 'done' : 'empty');
    setWellness((prev) =>
      prev
        ? { ...prev, mood: resolved }
        : {
            id: 'temp',
            user_id: userId,
            log_date: selectedDate,
            water_glasses: 0,
            sleep_hours: null,
            workout_summary: null,
            meal_notes: null,
            mood: resolved,
            wellness_notes: dailyNote || null,
            created_at: '',
            updated_at: '',
          }
    );
    try {
      const saved = await upsertWellnessLog(selectedDate, { mood: resolved });
      setWellness(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save mood.');
    }
  }

  async function handleSaveNote() {
    setSavingNote(true);
    setNoteSaved(false);
    try {
      const saved = await upsertWellnessLog(selectedDate, {
        wellness_notes: dailyNote.trim() || null,
      });
      setWellness(saved);
      setNoteSaved(true);
      playTickSound('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save daily note.');
    } finally {
      setSavingNote(false);
    }
  }

  const routineSteps = skincare
    .filter((s) => s.routine_type === routineTab)
    .sort((a, b) => a.step_order - b.step_order);

  const doneTasks = tasks.filter((t) => t.is_completed).length;
  const doneHabits = habits.filter((h) => isHabitDoneOn(h.id, selectedDate)).length;
  const doneRoutine = routineSteps.filter((s) => routineTicks.has(s.id)).length;
  const totalCount = tasks.length + habits.length + routineSteps.length;
  const doneCount = doneTasks + doneHabits + doneRoutine;
  const completionPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  useEffect(() => {
    if (
      !loading &&
      selectedDate === today &&
      totalCount > 0 &&
      completionPct === 100 &&
      prevPctRef.current < 100
    ) {
      setConfettiIntensity('full');
      setConfettiKey((k) => k + 1);
    }
    prevPctRef.current = completionPct;
  }, [completionPct, loading, selectedDate, today, totalCount]);

  const activeTheme = ((): PlannerTheme => {
    const attr = document.documentElement.getAttribute('data-theme');
    return attr === 'bold' || attr === 'bloom' ? attr : 'universal';
  })();

  const isToday = selectedDate === today;
  const { day, monthYear } = getDateParts(selectedDate);
  const dailyQuote = getDailyQuote(selectedDate);

  const flipClass =
    flipDirection === 'next'
      ? 'animate-flip-next'
      : flipDirection === 'prev'
        ? 'animate-flip-prev'
        : '';

  return (
    <div className="space-y-4">
      {/* Compact Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrevDay}
            aria-label="Previous day"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition active:scale-95 cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              const next = e.target.value;
              if (next) flipToDate(next, next > selectedDate ? 'next' : 'prev');
            }}
            className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-medium text-[var(--text)] outline-none focus:border-[var(--accent)]"
          />

          <button
            type="button"
            onClick={handleNextDay}
            aria-label="Next day"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition active:scale-95 cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {!isToday ? (
            <button
              type="button"
              onClick={handleJumpToday}
              className="h-10 rounded-full border border-[var(--accent)] bg-[var(--accent-soft)] px-3.5 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-contrast)] transition cursor-pointer"
            >
              Today
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-[var(--text-soft)] mr-1">
            Tap: ○ → ✓ → ✕
          </span>
          <button
            type="button"
            onClick={handleToggleSound}
            title={soundOn ? 'Mute notebook sounds' : 'Enable notebook sounds'}
            aria-label={soundOn ? 'Mute sounds' : 'Enable sounds'}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition cursor-pointer ${
              soundOn
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-soft)]'
            }`}
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger-text)]">
          {error}
        </div>
      ) : null}

      {/* Hardcover Notebook + Right Index Tabs */}
      <div
        className="relative flex items-stretch xl:pr-8 notebook-perspective"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="notebook-cover-frame relative w-full">
          {/* Top-down Confetti Celebration */}
          <ConfettiShower
            triggerKey={confettiKey}
            intensity={confettiIntensity}
            scope="viewport"
            theme={activeTheme}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[3px] sm:inset-[4px] rounded-[14px] sm:rounded-[22px] border border-dashed"
            style={{ borderColor: 'var(--notebook-cover-stitch)' }}
          />

          <div
            aria-hidden="true"
            className="notebook-ribbon absolute -top-0.5 sm:-top-1 left-1/2 -translate-x-1/2 z-30 h-6 w-3 sm:h-11 sm:w-5"
            style={{ backgroundColor: 'var(--accent)' }}
          />

          <div
            key={flipKey}
            className={`notebook-paper-stack notebook-dotgrid relative rounded-[12px] sm:rounded-[16px] border border-[var(--notebook-edge)] overflow-hidden ${flipClass}`}
          >
            {/* Interactive Page Curls */}
            <button
              type="button"
              onClick={handlePrevDay}
              title="Flip to previous day"
              aria-label="Flip to previous day"
              className="page-curl-left block absolute bottom-0 left-0 z-20 h-5 w-5 sm:h-7 sm:w-7 cursor-pointer"
            />
            <button
              type="button"
              onClick={handleNextDay}
              title="Flip to next day"
              aria-label="Flip to next day"
              className="page-curl-right block absolute bottom-0 right-0 z-20 h-5 w-5 sm:h-7 sm:w-7 cursor-pointer"
            />

            {/* Center Ring Binding (always visible for true open-book spread) */}
            <div
              aria-hidden="true"
              className="flex pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-3 sm:w-6 z-20 flex-col items-center justify-evenly py-6 sm:py-12"
            >
              {Array.from({ length: 8 }, (_, idx) => (
                <span
                  key={idx}
                  className="h-1.5 w-1.5 sm:h-2.5 sm:w-2.5 rounded-full border border-[var(--notebook-edge)] bg-[var(--notebook-cover)]/75 shadow-inner"
                />
              ))}
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-28 sm:py-36 text-[var(--text-muted)] gap-2">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
                <span className="text-xs sm:text-sm">Turning page…</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 divide-x divide-[var(--notebook-edge)]">
                {/* LEFT PAGE */}
                <div
                  className="relative p-2.5 sm:p-6 lg:p-8 pr-3 sm:pr-7 lg:pr-10 space-y-3.5 sm:space-y-6 min-w-0"
                  style={{ backgroundImage: 'var(--notebook-gutter-left)' }}
                >
                  {/* Stamped Editorial Date Block */}
                  <div className="flex items-center justify-between gap-1.5 pb-2.5 sm:pb-4 border-b border-[var(--notebook-edge)]">
                    <div className="flex items-center gap-1.5 sm:gap-3.5 min-w-0">
                      <span className="font-display text-2xl sm:text-5xl leading-none font-medium text-[var(--accent)] tracking-tight">
                        {day}
                      </span>
                      <div className="leading-tight min-w-0">
                        <p className="text-[9px] sm:text-xs font-semibold uppercase tracking-[0.08em] sm:tracking-[0.16em] text-[var(--text)] truncate">
                          {getWeekdayName(selectedDate)}
                          {isToday ? ' · Today' : ''}
                        </p>
                        <p className="text-[8.5px] sm:text-xs uppercase tracking-[0.08em] text-[var(--text-soft)] mt-0.5 truncate">
                          {monthYear}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Daily Sticker Picker */}
                  <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                    {DAILY_STICKERS.map((st) => {
                      const active = stickerId === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => handleSelectSticker(st.id)}
                          className={`inline-flex items-center gap-0.5 sm:gap-1 rounded-full border px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-[9px] sm:text-[11px] font-medium transition active:scale-95 cursor-pointer ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-xs'
                              : 'border-[var(--notebook-edge)] bg-[var(--surface)]/75 text-[var(--text-soft)] hover:border-[var(--accent)]'
                          }`}
                        >
                          <span>{st.emoji}</span>
                          <span className="hidden sm:inline">{st.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Tasks Section (3-State) */}
                  <section className="space-y-2 sm:space-y-3.5">
                    <div className="flex items-center justify-between gap-1">
                      <h2 className="font-display text-xs sm:text-xl text-[var(--text)] truncate">
                        <span className="notebook-highlight">Tasks</span>{' '}
                        <span className="text-[9px] sm:text-xs font-sans text-[var(--text-soft)]">
                          {doneTasks}/{tasks.length}
                        </span>
                      </h2>
                      <Link
                        to="/planner/planning"
                        className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline shrink-0"
                      >
                        All tasks <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>

                    <form onSubmit={handleQuickAddTask} className="flex items-center gap-1 sm:gap-2">
                      <input
                        type="text"
                        value={quickTitle}
                        onChange={(e) => setQuickTitle(e.target.value)}
                        placeholder="+ Task…"
                        className="flex-1 min-w-0 rounded-lg sm:rounded-xl border border-[var(--notebook-edge)] bg-[var(--surface)]/80 px-2 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-sm outline-none focus:border-[var(--accent)]"
                      />
                      <button
                        type="submit"
                        disabled={adding || !quickTitle.trim()}
                        aria-label="Add task"
                        className="inline-flex h-7 w-7 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg sm:rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer"
                      >
                        {adding ? <Loader2 className="h-3 w-3 sm:h-4 sm:w-4 animate-spin" /> : <Plus className="h-3 w-3 sm:h-4 sm:w-4" />}
                      </button>
                    </form>

                    {tasks.length === 0 ? (
                      <p className="py-3 sm:py-5 text-center text-[10px] sm:text-xs text-[var(--text-soft)] border border-dashed border-[var(--notebook-edge)] rounded-xl sm:rounded-2xl bg-[var(--surface)]/40 px-1">
                        Quiet page — add a task.
                      </p>
                    ) : (
                      <div className="space-y-1.5 sm:space-y-2">
                        {tasks.map((task) => (
                          <TickRow
                            key={task.id}
                            compact
                            markState={resolveVisualState(
                              task.is_completed,
                              userId,
                              selectedDate,
                              today,
                              `task_${task.id}`
                            )}
                            onToggle={() => void handleCycleTask(task)}
                            title={task.title}
                            subtitle={task.notes ?? `${task.priority}`}
                          />
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Daily Habits Section (3-State + Streak Badge) */}
                  <section className="space-y-2 sm:space-y-3.5 pt-2.5 sm:pt-4 border-t border-[var(--notebook-edge)]">
                    <div className="flex items-center justify-between gap-1">
                      <h2 className="font-display text-xs sm:text-xl text-[var(--text)] truncate">
                        <span className="notebook-highlight">Habits</span>{' '}
                        <span className="text-[9px] sm:text-xs font-sans text-[var(--text-soft)]">
                          {doneHabits}/{habits.length}
                        </span>
                      </h2>
                      <Link
                        to="/planner/goals-habits"
                        className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline shrink-0"
                      >
                        Manage <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>

                    {habits.length === 0 ? (
                      <p className="py-3 text-center text-[10px] sm:text-xs text-[var(--text-soft)] border border-dashed border-[var(--notebook-edge)] rounded-xl sm:rounded-2xl bg-[var(--surface)]/40">
                        No habits yet.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1 sm:gap-2">
                        {habits.map((habit) => {
                          const state = resolveVisualState(
                            isHabitDoneOn(habit.id, selectedDate),
                            userId,
                            selectedDate,
                            today,
                            `habit_${habit.id}`
                          );
                          const streak = computeHabitStreak(habit.id, recentHabitLogs, selectedDate);
                          return (
                            <button
                              key={habit.id}
                              type="button"
                              onClick={() => void handleCycleHabit(habit.id)}
                              className={`inline-flex items-center gap-1 rounded-full border px-2 sm:px-3 py-1 sm:py-1.5 text-[10px] sm:text-xs font-medium transition active:scale-95 cursor-pointer max-w-full ${
                                state === 'done'
                                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                                  : state === 'missed'
                                    ? 'border-[#E11D48] bg-[#FFE4E6] text-[#BE123C]'
                                    : state === 'auto-missed'
                                      ? 'border-[#E11D48]/35 bg-[#FFE4E6]/35 text-[#BE123C]/70'
                                      : 'border-[var(--notebook-edge)] bg-[var(--surface)]/85 text-[var(--text)] hover:border-[var(--accent)]'
                              }`}
                            >
                              <span className="flex h-3 w-3 sm:h-4 sm:w-4 shrink-0 items-center justify-center rounded-full border border-current/40">
                                {state === 'done' ? (
                                  <Check className="h-2 w-2 sm:h-2.5 sm:w-2.5 stroke-[3]" />
                                ) : state === 'missed' || state === 'auto-missed' ? (
                                  <X className="h-2 w-2 sm:h-2.5 sm:w-2.5 stroke-[3]" />
                                ) : null}
                              </span>
                              <span className="truncate">{habit.title}</span>
                              {streak > 0 ? (
                                <span
                                  className={`inline-flex items-center gap-0.5 text-[9px] sm:text-[10px] font-semibold shrink-0 ${
                                    state === 'done' ? 'text-white/90' : 'text-[#F97316]'
                                  }`}
                                >
                                  <Flame className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                                  {streak}
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </div>

                {/* RIGHT PAGE */}
                <div
                  className="relative p-2.5 sm:p-6 lg:p-8 pl-3 sm:pl-7 lg:pl-10 space-y-3.5 sm:space-y-6 min-w-0"
                  style={{ backgroundImage: 'var(--notebook-gutter-right)' }}
                >
                  {/* Top-Right Day Score Ink Stamp */}
                  <div className="flex items-center justify-between gap-1.5 pb-2.5 sm:pb-4 border-b border-[var(--notebook-edge)]">
                    <h2 className="font-display text-xs sm:text-xl text-[var(--text)] truncate">
                      <span className="notebook-highlight">Care</span>
                    </h2>
                    <div className="ink-stamp px-1.5 sm:px-2.5 py-0.5 sm:py-1 text-center leading-none select-none shrink-0">
                      <div className="text-[10px] sm:text-xs font-bold">{completionPct}%</div>
                      <div className="text-[6.5px] sm:text-[8px] font-semibold uppercase mt-0.5">Done</div>
                    </div>
                  </div>

                  {/* Skincare Routine (3-State) */}
                  <section className="space-y-2 sm:space-y-3">
                    <div className="flex justify-end">
                      <SegmentedToggle
                        options={[
                          { value: 'am', label: 'AM' },
                          { value: 'pm', label: 'PM' },
                        ]}
                        value={routineTab}
                        onChange={setRoutineTab}
                      />
                    </div>

                    {routineSteps.length === 0 ? (
                      <p className="py-3 text-center text-[10px] sm:text-xs text-[var(--text-soft)] border border-dashed border-[var(--notebook-edge)] rounded-xl sm:rounded-2xl bg-[var(--surface)]/40 px-1">
                        No {routineTab.toUpperCase()} steps.{' '}
                        <Link to="/planner/care" className="text-[var(--accent)] underline">
                          Add
                        </Link>
                      </p>
                    ) : (
                      <div className="space-y-1.5 sm:space-y-2">
                        {routineSteps.map((step) => (
                          <TickRow
                            key={step.id}
                            compact
                            markState={resolveVisualState(
                              routineTicks.has(step.id),
                              userId,
                              selectedDate,
                              today,
                              `skincare_${step.id}`
                            )}
                            onToggle={() => handleCycleRoutineStep(step.id)}
                            title={`${step.step_order}. ${step.product_name}`}
                            subtitle={step.notes ?? undefined}
                          />
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Wellness Check-in */}
                  <section className="space-y-2 sm:space-y-3 pt-2.5 sm:pt-4 border-t border-[var(--notebook-edge)]">
                    <div className="flex items-center justify-between gap-1">
                      <h2 className="font-display text-xs sm:text-xl text-[var(--text)]">
                        <span className="notebook-highlight">Wellness</span>
                      </h2>
                      <span className="text-[9.5px] sm:text-xs font-semibold text-[var(--accent)]">
                        {wellness?.water_glasses ?? 0}/{WATER_GLASS_COUNT}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 sm:grid-cols-8 gap-1 sm:gap-1.5">
                      {Array.from({ length: WATER_GLASS_COUNT }, (_, idx) => idx + 1).map((num) => {
                        const filled = (wellness?.water_glasses ?? 0) >= num;
                        return (
                          <button
                            key={num}
                            type="button"
                            onClick={() => void handleSetWater(num)}
                            aria-label={`Set water to ${num} glasses`}
                            className={`flex h-7 sm:h-10 items-center justify-center rounded-lg sm:rounded-xl border transition active:scale-90 cursor-pointer ${
                              filled
                                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                                : 'border-[var(--notebook-edge)] bg-[var(--surface)]/85 text-[var(--text-soft)] hover:border-[var(--accent)]'
                            }`}
                          >
                            <Droplets className="h-3 w-3 sm:h-4 sm:w-4" />
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap gap-1 sm:gap-1.5">
                      {MOODS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => void handleSetMood(m)}
                          className={`rounded-full border px-2 sm:px-3 py-0.5 sm:py-1 text-[9px] sm:text-xs font-medium transition active:scale-95 cursor-pointer ${
                            wellness?.mood === m
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                              : 'border-[var(--notebook-edge)] bg-[var(--surface)]/85 text-[var(--text-muted)] hover:border-[var(--accent)]'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* Ruled-Paper Daily Note */}
                  <section className="space-y-1.5 sm:space-y-2.5 pt-2.5 sm:pt-4 border-t border-[var(--notebook-edge)]">
                    <div className="flex items-center justify-between gap-1">
                      <h2 className="font-display text-xs sm:text-xl text-[var(--text)]">
                        <span className="notebook-highlight">Note</span>
                      </h2>
                      <div className="flex items-center gap-1.5">
                        {noteSaved ? (
                          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent)]">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Saved
                          </span>
                        ) : null}
                        <button
                          type="button"
                          disabled={savingNote}
                          onClick={() => void handleSaveNote()}
                          className="rounded-lg bg-[var(--accent)] px-2 sm:px-3 py-0.5 sm:py-1 text-[10px] sm:text-xs font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
                        >
                          {savingNote ? '…' : 'Save'}
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={3}
                      value={dailyNote}
                      onChange={(e) => {
                        setDailyNote(e.target.value);
                        setNoteSaved(false);
                      }}
                      placeholder="Reflections…"
                      className="notebook-ruled w-full rounded-lg sm:rounded-xl border border-[var(--notebook-edge)] bg-[var(--surface)]/65 px-2 sm:px-3.5 py-1.5 sm:py-2 text-[10.5px] sm:text-sm text-[var(--text)] placeholder:text-[var(--text-soft)] outline-none focus:border-[var(--accent)] resize-none"
                    />
                  </section>
                </div>
              </div>
            )}

            {/* Footer with Daily Quote & Page Turns */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-6 sm:px-10 py-3 border-t border-[var(--notebook-edge)] bg-[var(--notebook-paper-alt)]/85 text-xs text-[var(--text-muted)]">
              <button
                type="button"
                onClick={handlePrevDay}
                className="inline-flex items-center gap-1 hover:text-[var(--accent)] font-medium cursor-pointer shrink-0"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev page
              </button>

              <p className="font-display italic text-[11px] sm:text-xs text-[var(--text-soft)] text-center px-2">
                &ldquo;{dailyQuote}&rdquo;
              </p>

              <button
                type="button"
                onClick={handleNextDay}
                className="inline-flex items-center gap-1 hover:text-[var(--accent)] font-medium cursor-pointer shrink-0"
              >
                Next page
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Side Index Tabs */}
        <nav
          aria-label="Notebook quick index tabs"
          className="hidden xl:flex flex-col justify-center gap-2.5 absolute right-0 inset-y-0 z-10"
        >
          {INDEX_TABS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              title={`Open ${item.label}`}
              className="flex items-center justify-center rounded-r-xl py-4 w-8 text-[10px] font-semibold uppercase tracking-[0.14em] text-white shadow-sm transition-all hover:w-10"
              style={{
                backgroundColor: item.color,
                writingMode: 'vertical-rl',
              }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
