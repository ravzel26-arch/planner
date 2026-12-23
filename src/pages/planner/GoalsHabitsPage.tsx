import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Check, Flame, Loader2, Target, Trash2, X } from 'lucide-react';
import {
  createGoal,
  createHabit,
  deleteGoal,
  deleteHabit,
  listGoals,
  listHabitLogs,
  listHabits,
  toggleHabitLog,
  updateGoal,
  type Goal,
  type GoalTimeframe,
  type Habit,
  type HabitLog,
} from '@backend/index';
import { addDaysToDateString, getLastNDates, getTodayDateString } from '../../lib/dateUtils';
import {
  computeHabitStreak,
  nextTickState,
  playTickSound,
  resolveVisualState,
  setItemCleared,
  setItemMissed,
  type TickState,
} from '../../lib/notebookDelight';
import { useAuth } from '../../context/AuthContext';
import { ModuleHeader } from '../../components/planner/ui/ModuleHeader';
import { SectionCard, SegmentedToggle, SummaryStrip } from '../../components/planner/ui/SectionCard';
import { SlideOverModal } from '../../components/planner/ui/SlideOverModal';

export function GoalsHabitsPage() {
  const { profile } = useAuth();
  const userId = profile?.id ?? 'anon';
  const today = getTodayDateString();
  const weekDates = getLastNDates(7);
  const startDate = addDaysToDateString(today, -60);
  const endDate = weekDates[weekDates.length - 1] ?? today;
  const [, setTickRevision] = useState(0);

  const [tab, setTab] = useState<'habits' | 'goals'>('habits');
  const [goals, setGoals] = useState<Goal[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [logs, setLogs] = useState<HabitLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [habitModalOpen, setHabitModalOpen] = useState(false);
  const [habitTitle, setHabitTitle] = useState('');
  const [habitTarget, setHabitTarget] = useState(7);
  const [savingHabit, setSavingHabit] = useState(false);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTimeframe, setGoalTimeframe] = useState<GoalTimeframe>('short_term');
  const [goalTargetDate, setGoalTargetDate] = useState('');
  const [savingGoal, setSavingGoal] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [goalsData, habitsData, logsData] = await Promise.all([
        listGoals(),
        listHabits({ includeArchived: false }),
        listHabitLogs({ startDate, endDate }),
      ]);
      setGoals(goalsData);
      setHabits(habitsData);
      setLogs(logsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load goals and habits.');
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function isLogged(habitId: string, date: string): boolean {
    return logs.some((l) => l.habit_id === habitId && l.log_date === date && l.completed);
  }

  async function handleToggleLog(habitId: string, logDate: string) {
    const key = `habit_${habitId}`;
    const done = isLogged(habitId, logDate);
    const visual = resolveVisualState(done, userId, logDate, today, key);
    const current: TickState = visual === 'auto-missed' ? 'empty' : visual;
    const next = nextTickState(current);

    playTickSound(next);
    setItemMissed(userId, logDate, key, next === 'missed');
    setItemCleared(userId, logDate, key, next === 'empty');
    setTickRevision((r) => r + 1);

    const shouldBeDone = next === 'done';
    if (shouldBeDone !== done) {
      if (shouldBeDone) {
        setLogs((prev) => [
          ...prev,
          {
            id: `temp-${habitId}-${logDate}`,
            habit_id: habitId,
            user_id: userId,
            log_date: logDate,
            completed: true,
            created_at: '',
          },
        ]);
      } else {
        setLogs((prev) => prev.filter((l) => !(l.habit_id === habitId && l.log_date === logDate)));
      }
      try {
        const result = await toggleHabitLog(habitId, logDate);
        if (result) {
          setLogs((prev) => [
            ...prev.filter((l) => !(l.habit_id === habitId && l.log_date === logDate)),
            result,
          ]);
        } else {
          setLogs((prev) => prev.filter((l) => !(l.habit_id === habitId && l.log_date === logDate)));
        }
      } catch (err) {
        void loadData();
        setError(err instanceof Error ? err.message : 'Unable to update habit log.');
      }
    }
  }

  async function handleAddHabit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingHabit(true);
    try {
      const created = await createHabit({ title: habitTitle, target_per_week: habitTarget });
      setHabits((prev) => [created, ...prev]);
      setHabitTitle('');
      setHabitTarget(7);
      setHabitModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create habit.');
    } finally {
      setSavingHabit(false);
    }
  }

  async function handleDeleteHabit(id: string) {
    setHabits((prev) => prev.filter((h) => h.id !== id));
    try {
      await deleteHabit(id);
    } catch (err) {
      void loadData();
      setError(err instanceof Error ? err.message : 'Unable to delete habit.');
    }
  }

  async function handleAddGoal(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingGoal(true);
    try {
      const created = await createGoal({
        title: goalTitle,
        timeframe: goalTimeframe,
        target_date: goalTargetDate || null,
      });
      setGoals((prev) => [created, ...prev]);
      setGoalTitle('');
      setGoalTargetDate('');
      setGoalModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create goal.');
    } finally {
      setSavingGoal(false);
    }
  }

  async function handleBumpGoal(goal: Goal, nextPct: number) {
    const clamped = Math.max(0, Math.min(100, nextPct));
    const nextStatus = clamped === 100 ? 'completed' : 'active';
    setGoals((prev) =>
      prev.map((g) => (g.id === goal.id ? { ...g, progress_percent: clamped, status: nextStatus } : g))
    );
    try {
      await updateGoal(goal.id, { progress_percent: clamped, status: nextStatus });
    } catch (err) {
      void loadData();
      setError(err instanceof Error ? err.message : 'Unable to update goal.');
    }
  }

  async function handleDeleteGoal(id: string) {
    setGoals((prev) => prev.filter((g) => g.id !== id));
    try {
      await deleteGoal(id);
    } catch (err) {
      void loadData();
      setError(err instanceof Error ? err.message : 'Unable to delete goal.');
    }
  }

  const habitsDoneToday = habits.filter((h) => isLogged(h.id, today)).length;
  const completedGoals = goals.filter((g) => g.status === 'completed').length;

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon={<Target className="h-5 w-5" />}
        title="Goals & Habits"
        subtitle="Build daily consistency with one-tap check-ins and clear milestones."
        actionLabel={tab === 'habits' ? 'Add Habit' : 'Add Goal'}
        onAction={() => (tab === 'habits' ? setHabitModalOpen(true) : setGoalModalOpen(true))}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SummaryStrip
          items={[
            { label: 'Habits today', value: `${habitsDoneToday}/${habits.length}`, accent: true },
            { label: 'Goals done', value: `${completedGoals}/${goals.length}` },
          ]}
        />
        <SegmentedToggle
          options={[
            { value: 'habits', label: 'Habits' },
            { value: 'goals', label: 'Goals' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>

      {error ? (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger-text)]">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-[var(--text-muted)] gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
          <span className="text-sm">Loading goals and habits…</span>
        </div>
      ) : tab === 'habits' ? (
        <SectionCard title="Daily Habits" subtitle="Tap the large circle to tick today, or tap any of the 7-day dots.">
          {habits.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-soft)]">
              No habits yet. Tap &ldquo;+ Add Habit&rdquo; to start tracking.
            </p>
          ) : (
            <div className="space-y-2.5">
              {habits.map((habit) => {
                const todayState = resolveVisualState(
                  isLogged(habit.id, today),
                  userId,
                  today,
                  today,
                  `habit_${habit.id}`
                );
                const streak = computeHabitStreak(habit.id, logs, today);
                const weekCount = weekDates.filter((d) => isLogged(habit.id, d)).length;
                return (
                  <div
                    key={habit.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => void handleToggleLog(habit.id, today)}
                        aria-label={`Cycle ${habit.title} today`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl active:scale-90 transition cursor-pointer"
                      >
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-all ${
                            todayState === 'done'
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)] scale-105'
                              : todayState === 'missed'
                                ? 'border-[#E11D48] bg-[#FFE4E6] text-[#E11D48] scale-105'
                                : 'border-[var(--border-strong)] bg-[var(--surface)] text-transparent hover:border-[var(--accent)]'
                          }`}
                        >
                          {todayState === 'done' ? (
                            <Check className="h-4 w-4 stroke-[3]" />
                          ) : todayState === 'missed' ? (
                            <X className="h-4 w-4 stroke-[3]" />
                          ) : null}
                        </span>
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p
                            className={`text-sm font-medium truncate ${
                              todayState === 'done'
                                ? 'text-[var(--accent)]'
                                : todayState === 'missed'
                                  ? 'text-[#BE123C]'
                                  : 'text-[var(--text)]'
                            }`}
                          >
                            {habit.title}
                          </p>
                          {streak > 0 ? (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#FFF7ED] border border-[#FDBA74]/50 px-2 py-0.5 text-[10px] font-semibold text-[#EA580C]">
                              <Flame className="h-3 w-3" />
                              {streak}d
                            </span>
                          ) : null}
                        </div>
                        <p className="text-[11px] text-[var(--text-soft)]">
                          {weekCount}/{habit.target_per_week} this week
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="hidden sm:flex items-center gap-1.5">
                        {weekDates.map((d) => {
                          const logged = isLogged(habit.id, d);
                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() => void handleToggleLog(habit.id, d)}
                              title={d}
                              className={`h-5 w-5 rounded-full border transition cursor-pointer ${
                                logged
                                  ? 'border-[var(--accent)] bg-[var(--accent)]'
                                  : 'border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--accent)]'
                              }`}
                            />
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteHabit(habit.id)}
                        className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      ) : goals.length === 0 ? (
        <SectionCard>
          <p className="py-10 text-center text-sm text-[var(--text-soft)]">
            No goals yet. Tap &ldquo;+ Add Goal&rdquo; to set your next milestone.
          </p>
        </SectionCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((goal) => {
            const isComplete = goal.status === 'completed' || goal.progress_percent === 100;
            return (
              <SectionCard key={goal.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => void handleBumpGoal(goal, isComplete ? 0 : 100)}
                      aria-label={`Toggle ${goal.title} complete`}
                      className="flex h-10 w-10 -ml-2 -mt-1 shrink-0 items-center justify-center rounded-xl active:scale-90 transition cursor-pointer"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition ${
                          isComplete
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                            : 'border-[var(--border-strong)] bg-[var(--surface)] text-transparent hover:border-[var(--accent)]'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      </span>
                    </button>
                    <div className="min-w-0">
                      <p className={`text-sm font-semibold ${isComplete ? 'line-through text-[var(--text-soft)]' : 'text-[var(--text)]'}`}>
                        {goal.title}
                      </p>
                      <p className="text-xs text-[var(--text-soft)]">
                        {goal.timeframe === 'short_term' ? 'Short-term' : 'Long-term'}
                        {goal.target_date ? ` · Due ${goal.target_date}` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteGoal(goal.id)}
                    className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="h-2.5 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                      style={{ width: `${goal.progress_percent}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--accent)]">{goal.progress_percent}%</span>
                    <button
                      type="button"
                      disabled={isComplete}
                      onClick={() => void handleBumpGoal(goal, goal.progress_percent + 25)}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-medium text-[var(--text)] hover:border-[var(--accent)] disabled:opacity-40 cursor-pointer"
                    >
                      +25%
                    </button>
                  </div>
                </div>
              </SectionCard>
            );
          })}
        </div>
      )}

      {/* Habit Modal */}
      <SlideOverModal open={habitModalOpen} title="Add Habit" onClose={() => setHabitModalOpen(false)}>
        <form onSubmit={handleAddHabit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-muted)] block">Habit name</label>
            <input
              type="text"
              required
              autoFocus
              value={habitTitle}
              onChange={(e) => setHabitTitle(e.target.value)}
              placeholder="e.g. Morning walk, Read 20 mins"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-muted)] block">Target days per week</label>
            <input
              type="number"
              min={1}
              max={7}
              value={habitTarget}
              onChange={(e) => setHabitTarget(Number(e.target.value))}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <button
            type="submit"
            disabled={savingHabit}
            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {savingHabit ? 'Saving…' : 'Add Habit'}
          </button>
        </form>
      </SlideOverModal>

      {/* Goal Modal */}
      <SlideOverModal open={goalModalOpen} title="Add Goal" onClose={() => setGoalModalOpen(false)}>
        <form onSubmit={handleAddGoal} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-muted)] block">Goal title</label>
            <input
              type="text"
              required
              autoFocus
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="e.g. Save ₹20,000 emergency fund"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)] block">Timeframe</label>
              <select
                value={goalTimeframe}
                onChange={(e) => setGoalTimeframe(e.target.value as GoalTimeframe)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              >
                <option value="short_term">Short-term</option>
                <option value="long_term">Long-term</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)] block">Target date</label>
              <input
                type="date"
                value={goalTargetDate}
                onChange={(e) => setGoalTargetDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={savingGoal}
            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {savingGoal ? 'Saving…' : 'Add Goal'}
          </button>
        </form>
      </SlideOverModal>
    </div>
  );
}
