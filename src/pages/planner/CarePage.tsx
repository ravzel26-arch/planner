import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Loader2, Pencil, RotateCcw, Sparkles, Trash2 } from 'lucide-react';
import {
  createPersonalCareItem,
  createSkincareStep,
  deletePersonalCareItem,
  deleteSkincareStep,
  listPersonalCare,
  listSkincareRoutines,
  updatePersonalCareItem,
  updateSkincareStep,
  type PersonalCare,
  type PersonalCareCategory,
  type SkincareRoutine,
  type SkincareRoutineType,
} from '@backend/index';
import { clearDailyTickSet, loadDailyTickSet, saveDailyTickSet } from '../../lib/dailyTicks';
import { formatShortDate, getTodayDateString } from '../../lib/dateUtils';
import {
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
import { TickRow } from '../../components/planner/ui/TickRow';

const CARE_CATEGORIES: PersonalCareCategory[] = ['haircare', 'bodycare', 'grooming', 'other'];

export function CarePage() {
  const { profile } = useAuth();
  const userId = profile?.id ?? 'anon';
  const today = getTodayDateString();
  const [, setTickRevision] = useState(0);

  const [tab, setTab] = useState<'routine' | 'care'>('routine');
  const [skincare, setSkincare] = useState<SkincareRoutine[]>([]);
  const [careItems, setCareItems] = useState<PersonalCare[]>([]);
  const [routineTicks, setRoutineTicks] = useState<Set<string>>(() =>
    loadDailyTickSet('skincare', today)
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | PersonalCareCategory>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Step Modal
  const [stepModalOpen, setStepModalOpen] = useState(false);
  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [stepType, setStepType] = useState<SkincareRoutineType>('am');
  const [stepOrder, setStepOrder] = useState(1);
  const [productName, setProductName] = useState('');
  const [stepNotes, setStepNotes] = useState('');
  const [savingStep, setSavingStep] = useState(false);

  // Personal Care Modal
  const [careModalOpen, setCareModalOpen] = useState(false);
  const [careTitle, setCareTitle] = useState('');
  const [careCategory, setCareCategory] = useState<PersonalCareCategory>('haircare');
  const [careFrequency, setCareFrequency] = useState('');
  const [careNextDue, setCareNextDue] = useState('');
  const [savingCare, setSavingCare] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [skincareData, careData] = await Promise.all([
        listSkincareRoutines(),
        listPersonalCare(),
      ]);
      setSkincare(skincareData);
      setCareItems(careData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load care routines.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function toggleRoutineTick(stepId: string) {
    const key = `skincare_${stepId}`;
    const done = routineTicks.has(stepId);
    const visual = resolveVisualState(done, userId, today, today, key);
    const current: TickState = visual === 'auto-missed' ? 'empty' : visual;
    const next = nextTickState(current);

    playTickSound(next);
    setItemMissed(userId, today, key, next === 'missed');
    setItemCleared(userId, today, key, next === 'empty');

    setRoutineTicks((prev) => {
      const updated = new Set(prev);
      if (next === 'done') updated.add(stepId);
      else updated.delete(stepId);
      saveDailyTickSet('skincare', today, updated);
      return updated;
    });
    setTickRevision((r) => r + 1);
  }

  function handleResetToday() {
    clearDailyTickSet('skincare', today);
    setRoutineTicks(new Set());
  }

  function openNewStep(type: SkincareRoutineType = 'am') {
    const count = skincare.filter((s) => s.routine_type === type).length;
    setEditingStepId(null);
    setStepType(type);
    setStepOrder(count + 1);
    setProductName('');
    setStepNotes('');
    setStepModalOpen(true);
  }

  function openEditStep(step: SkincareRoutine) {
    setEditingStepId(step.id);
    setStepType(step.routine_type);
    setStepOrder(step.step_order);
    setProductName(step.product_name);
    setStepNotes(step.notes ?? '');
    setStepModalOpen(true);
  }

  async function handleSaveStep(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingStep(true);
    setError(null);
    try {
      const payload = {
        routine_type: stepType,
        step_order: stepOrder,
        product_name: productName,
        notes: stepNotes.trim() || null,
      };
      if (editingStepId) {
        const updated = await updateSkincareStep(editingStepId, payload);
        setSkincare((prev) =>
          prev.map((s) => (s.id === updated.id ? updated : s)).sort((a, b) => a.step_order - b.step_order)
        );
      } else {
        const created = await createSkincareStep(payload);
        setSkincare((prev) => [...prev, created].sort((a, b) => a.step_order - b.step_order));
      }
      setStepModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save step.');
    } finally {
      setSavingStep(false);
    }
  }

  async function handleDeleteStep(id: string) {
    setSkincare((prev) => prev.filter((s) => s.id !== id));
    try {
      await deleteSkincareStep(id);
    } catch (err) {
      void loadData();
      setError(err instanceof Error ? err.message : 'Unable to delete step.');
    }
  }

  async function handleToggleCareToday(item: PersonalCare) {
    const isDoneToday = item.last_done_date === today;
    const nextDate = isDoneToday ? null : today;
    setCareItems((prev) =>
      prev.map((c) => (c.id === item.id ? { ...c, last_done_date: nextDate } : c))
    );
    try {
      await updatePersonalCareItem(item.id, { last_done_date: nextDate });
    } catch (err) {
      void loadData();
      setError(err instanceof Error ? err.message : 'Unable to update care item.');
    }
  }

  async function handleAddCare(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingCare(true);
    try {
      const created = await createPersonalCareItem({
        category: careCategory,
        title: careTitle,
        frequency: careFrequency.trim() || null,
        next_due_date: careNextDue || null,
      });
      setCareItems((prev) => [created, ...prev]);
      setCareTitle('');
      setCareFrequency('');
      setCareNextDue('');
      setCareModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add care item.');
    } finally {
      setSavingCare(false);
    }
  }

  async function handleDeleteCare(id: string) {
    setCareItems((prev) => prev.filter((c) => c.id !== id));
    try {
      await deletePersonalCareItem(id);
    } catch (err) {
      void loadData();
      setError(err instanceof Error ? err.message : 'Unable to delete item.');
    }
  }

  const amSteps = skincare.filter((s) => s.routine_type === 'am').sort((a, b) => a.step_order - b.step_order);
  const pmSteps = skincare.filter((s) => s.routine_type === 'pm').sort((a, b) => a.step_order - b.step_order);
  const amDone = amSteps.filter((s) => routineTicks.has(s.id)).length;
  const pmDone = pmSteps.filter((s) => routineTicks.has(s.id)).length;
  const visibleCare = careItems.filter((c) =>
    categoryFilter === 'all' ? true : c.category === categoryFilter
  );

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon={<Sparkles className="h-5 w-5" />}
        title="Skincare & Personal Care"
        subtitle="Set up your routine once, then simply tap to tick it off each day."
        actionLabel={tab === 'routine' ? 'Add Step' : 'Add Care Item'}
        onAction={() => (tab === 'routine' ? openNewStep('am') : setCareModalOpen(true))}
        rightSlot={
          tab === 'routine' && routineTicks.size > 0 ? (
            <button
              type="button"
              onClick={handleResetToday}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Today
            </button>
          ) : null
        }
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SummaryStrip
          items={[
            { label: 'AM done', value: `${amDone}/${amSteps.length}`, accent: true },
            { label: 'PM done', value: `${pmDone}/${pmSteps.length}` },
            { label: 'Care items', value: String(careItems.length) },
          ]}
        />
        <SegmentedToggle
          options={[
            { value: 'routine', label: 'Daily Routine' },
            { value: 'care', label: 'Personal Care' },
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
          <span className="text-sm">Loading routines…</span>
        </div>
      ) : tab === 'routine' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {(['am', 'pm'] as const).map((type) => {
            const steps = type === 'am' ? amSteps : pmSteps;
            const done = type === 'am' ? amDone : pmDone;
            return (
              <SectionCard
                key={type}
                title={type === 'am' ? 'Morning (AM)' : 'Evening (PM)'}
                subtitle={`${done}/${steps.length} completed today`}
                action={
                  <button
                    type="button"
                    onClick={() => openNewStep(type)}
                    className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
                  >
                    + Add {type.toUpperCase()} step
                  </button>
                }
              >
                {steps.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[var(--text-soft)]">
                    No {type.toUpperCase()} steps yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {steps.map((step) => (
                      <TickRow
                        key={step.id}
                        markState={resolveVisualState(
                          routineTicks.has(step.id),
                          userId,
                          today,
                          today,
                          `skincare_${step.id}`
                        )}
                        onToggle={() => toggleRoutineTick(step.id)}
                        title={`${step.step_order}. ${step.product_name}`}
                        subtitle={step.notes ?? undefined}
                        actions={
                          <>
                            <button
                              type="button"
                              onClick={() => openEditStep(step)}
                              className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteStep(step.id)}
                              className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        }
                      />
                    ))}
                  </div>
                )}
              </SectionCard>
            );
          })}
        </div>
      ) : (
        <SectionCard
          title="Personal Care"
          subtitle="Tap any circle to mark done today. Tap again to undo."
          action={
            <div className="flex flex-wrap gap-1.5">
              {(['all', ...CARE_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize transition cursor-pointer ${
                    categoryFilter === cat
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] text-[var(--text-soft)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          }
        >
          {visibleCare.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-soft)]">
              No personal care items yet.
            </p>
          ) : (
            <div className="space-y-2">
              {visibleCare.map((item) => (
                <TickRow
                  key={item.id}
                  checked={item.last_done_date === today}
                  onToggle={() => void handleToggleCareToday(item)}
                  title={item.title}
                  subtitle={[
                    item.frequency ?? 'Flexible',
                    item.last_done_date ? `Last: ${formatShortDate(item.last_done_date)}` : null,
                    item.next_due_date ? `Next: ${formatShortDate(item.next_due_date)}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  badge={
                    <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium capitalize text-[var(--accent)]">
                      {item.category}
                    </span>
                  }
                  actions={
                    <button
                      type="button"
                      onClick={() => void handleDeleteCare(item.id)}
                      className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  }
                />
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {/* Step Modal */}
      <SlideOverModal
        open={stepModalOpen}
        title={editingStepId ? 'Edit Skincare Step' : 'Add Skincare Step'}
        onClose={() => setStepModalOpen(false)}
      >
        <form onSubmit={handleSaveStep} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)] block">Routine</label>
              <select
                value={stepType}
                onChange={(e) => setStepType(e.target.value as SkincareRoutineType)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              >
                <option value="am">Morning (AM)</option>
                <option value="pm">Evening (PM)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)] block">Step order</label>
              <input
                type="number"
                min={1}
                value={stepOrder}
                onChange={(e) => setStepOrder(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-muted)] block">Product name</label>
            <input
              type="text"
              required
              autoFocus
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g. Gentle Cleanser"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-muted)] block">Notes</label>
            <input
              type="text"
              value={stepNotes}
              onChange={(e) => setStepNotes(e.target.value)}
              placeholder="Optional tip or frequency"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <button
            type="submit"
            disabled={savingStep}
            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {savingStep ? 'Saving…' : editingStepId ? 'Save Changes' : 'Add Step'}
          </button>
        </form>
      </SlideOverModal>

      {/* Personal Care Modal */}
      <SlideOverModal
        open={careModalOpen}
        title="Add Personal Care Item"
        onClose={() => setCareModalOpen(false)}
      >
        <form onSubmit={handleAddCare} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-muted)] block">Item name</label>
            <input
              type="text"
              required
              autoFocus
              value={careTitle}
              onChange={(e) => setCareTitle(e.target.value)}
              placeholder="e.g. Hair oil mask"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)] block">Category</label>
              <select
                value={careCategory}
                onChange={(e) => setCareCategory(e.target.value as PersonalCareCategory)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm capitalize outline-none focus:border-[var(--accent)]"
              >
                {CARE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)] block">Frequency</label>
              <input
                type="text"
                value={careFrequency}
                onChange={(e) => setCareFrequency(e.target.value)}
                placeholder="e.g. Weekly"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-muted)] block">Next due date</label>
            <input
              type="date"
              value={careNextDue}
              onChange={(e) => setCareNextDue(e.target.value)}
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <button
            type="submit"
            disabled={savingCare}
            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {savingCare ? 'Saving…' : 'Add Care Item'}
          </button>
        </form>
      </SlideOverModal>
    </div>
  );
}
