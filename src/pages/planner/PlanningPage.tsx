import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, Loader2, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  createCalendarEvent,
  createTask,
  deleteCalendarEvent,
  deleteTask,
  listCalendarEvents,
  listTasks,
  toggleTaskComplete,
  updateCalendarEvent,
  updateTask,
  type CalendarEvent,
  type Task,
  type TaskPriority,
} from '@backend/index';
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

type Tab = 'tasks' | 'events';
type TaskFilter = 'active' | 'completed' | 'all';

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  high: 'bg-[var(--danger-bg)] text-[var(--danger-text)] border-[var(--danger-border)]',
  medium: 'bg-[var(--warning-bg)] text-[var(--warning-text)] border-[var(--warning-border)]',
  low: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--border)]',
};

export function PlanningPage() {
  const { profile } = useAuth();
  const userId = profile?.id ?? 'anon';
  const today = getTodayDateString();
  const [, setTickRevision] = useState(0);
  const [tab, setTab] = useState<Tab>('tasks');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [taskFilter, setTaskFilter] = useState<TaskFilter>('active');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickAdding, setQuickAdding] = useState(false);

  // Task Modal
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskNotes, setTaskNotes] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [savingTask, setSavingTask] = useState(false);

  // Event Modal
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState(getTodayDateString());
  const [evStart, setEvStart] = useState('');
  const [evEnd, setEvEnd] = useState('');
  const [evCategory, setEvCategory] = useState('general');
  const [evDescription, setEvDescription] = useState('');
  const [savingEvent, setSavingEvent] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [tasksData, eventsData] = await Promise.all([
        listTasks({ includeArchived: false }),
        listCalendarEvents(),
      ]);
      setTasks(tasksData);
      setEvents(eventsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load planning data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function openNewTask() {
    setEditingTaskId(null);
    setTaskTitle('');
    setTaskNotes('');
    setTaskDueDate(getTodayDateString());
    setTaskPriority('medium');
    setTaskModalOpen(true);
  }

  function openEditTask(task: Task) {
    setEditingTaskId(task.id);
    setTaskTitle(task.title);
    setTaskNotes(task.notes ?? '');
    setTaskDueDate(task.due_date ?? '');
    setTaskPriority(task.priority);
    setTaskModalOpen(true);
  }

  async function handleQuickAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;
    setQuickAdding(true);
    try {
      const created = await createTask({ title, due_date: getTodayDateString(), priority: 'medium' });
      setTasks((prev) => [created, ...prev]);
      setQuickTitle('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add task.');
    } finally {
      setQuickAdding(false);
    }
  }

  async function handleSaveTask(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingTask(true);
    setError(null);
    try {
      const payload = {
        title: taskTitle,
        notes: taskNotes.trim() || null,
        due_date: taskDueDate || null,
        priority: taskPriority,
      };
      if (editingTaskId) {
        const updated = await updateTask(editingTaskId, payload);
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      } else {
        const created = await createTask(payload);
        setTasks((prev) => [created, ...prev]);
      }
      setTaskModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save task.');
    } finally {
      setSavingTask(false);
    }
  }

  async function handleToggleTask(task: Task) {
    const dateKey = task.due_date ?? today;
    const itemKey = `task_${task.id}`;
    const visual = resolveVisualState(task.is_completed, userId, dateKey, today, itemKey);
    const current: TickState = visual === 'auto-missed' ? 'empty' : visual;
    const next = nextTickState(current);

    playTickSound(next);
    setItemMissed(userId, dateKey, itemKey, next === 'missed');
    setItemCleared(userId, dateKey, itemKey, next === 'empty');
    setTickRevision((r) => r + 1);

    const shouldBeDone = next === 'done';
    if (shouldBeDone !== task.is_completed) {
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, is_completed: shouldBeDone } : t))
      );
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

  async function handleDeleteTask(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    try {
      await deleteTask(id);
    } catch (err) {
      void loadData();
      setError(err instanceof Error ? err.message : 'Unable to delete task.');
    }
  }

  function openNewEvent() {
    setEditingEventId(null);
    setEvTitle('');
    setEvDate(getTodayDateString());
    setEvStart('');
    setEvEnd('');
    setEvCategory('general');
    setEvDescription('');
    setEventModalOpen(true);
  }

  function openEditEvent(ev: CalendarEvent) {
    setEditingEventId(ev.id);
    setEvTitle(ev.title);
    setEvDate(ev.event_date);
    setEvStart(ev.start_time ? ev.start_time.slice(0, 5) : '');
    setEvEnd(ev.end_time ? ev.end_time.slice(0, 5) : '');
    setEvCategory(ev.category);
    setEvDescription(ev.description ?? '');
    setEventModalOpen(true);
  }

  async function handleSaveEvent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingEvent(true);
    setError(null);
    try {
      const payload = {
        title: evTitle,
        event_date: evDate,
        start_time: evStart || null,
        end_time: evEnd || null,
        category: evCategory.trim() || 'general',
        description: evDescription.trim() || null,
      };
      if (editingEventId) {
        const updated = await updateCalendarEvent(editingEventId, payload);
        setEvents((prev) => prev.map((ev) => (ev.id === updated.id ? updated : ev)));
      } else {
        const created = await createCalendarEvent(payload);
        setEvents((prev) =>
          [...prev, created].sort((a, b) => a.event_date.localeCompare(b.event_date))
        );
      }
      setEventModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save event.');
    } finally {
      setSavingEvent(false);
    }
  }

  async function handleDeleteEvent(id: string) {
    setEvents((prev) => prev.filter((ev) => ev.id !== id));
    try {
      await deleteCalendarEvent(id);
    } catch (err) {
      void loadData();
      setError(err instanceof Error ? err.message : 'Unable to delete event.');
    }
  }

  const doneCount = tasks.filter((t) => t.is_completed).length;
  const openCount = tasks.length - doneCount;
  const filteredTasks = tasks.filter((t) => {
    if (taskFilter === 'active') return !t.is_completed;
    if (taskFilter === 'completed') return t.is_completed;
    return true;
  });

  const eventsByDate = events.reduce<Record<string, CalendarEvent[]>>((acc, ev) => {
    const bucket = acc[ev.event_date] ?? [];
    bucket.push(ev);
    acc[ev.event_date] = bucket;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon={<CalendarDays className="h-5 w-5" />}
        title="Planning & Calendar"
        subtitle="Stay clear on what needs to happen today and what's coming up."
        actionLabel={tab === 'tasks' ? 'Add Task' : 'Add Event'}
        onAction={tab === 'tasks' ? openNewTask : openNewEvent}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SummaryStrip
          items={[
            { label: 'Done', value: `${doneCount}/${tasks.length}`, accent: true },
            { label: 'Open', value: String(openCount) },
            { label: 'Events', value: String(events.length) },
          ]}
        />
        <SegmentedToggle
          options={[
            { value: 'tasks', label: 'Tasks' },
            { value: 'events', label: 'Calendar' },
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
          <span className="text-sm">Loading planning…</span>
        </div>
      ) : tab === 'tasks' ? (
        <SectionCard
          title="Tasks"
          action={
            <div className="flex items-center gap-1.5">
              {(['active', 'completed', 'all'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setTaskFilter(f)}
                  className={`rounded-full px-3 py-1 text-xs font-medium capitalize border transition cursor-pointer ${
                    taskFilter === f
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] text-[var(--text-soft)]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          }
        >
          <form onSubmit={handleQuickAdd} className="flex items-center gap-2">
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="+ Quick add a task for today…"
              className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={quickAdding || !quickTitle.trim()}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer"
            >
              {quickAdding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            </button>
          </form>

          {filteredTasks.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-soft)]">
              No {taskFilter === 'all' ? '' : `${taskFilter} `}tasks yet.
            </p>
          ) : (
            <div className="space-y-2">
              {filteredTasks.map((task) => (
                <TickRow
                  key={task.id}
                  markState={resolveVisualState(
                    task.is_completed,
                    userId,
                    task.due_date ?? today,
                    today,
                    `task_${task.id}`
                  )}
                  onToggle={() => void handleToggleTask(task)}
                  title={task.title}
                  subtitle={
                    [task.due_date ? `Due ${formatShortDate(task.due_date)}` : null, task.notes]
                      .filter(Boolean)
                      .join(' · ') || undefined
                  }
                  badge={
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${PRIORITY_STYLES[task.priority]}`}
                    >
                      {task.priority}
                    </span>
                  }
                  actions={
                    <>
                      <button
                        type="button"
                        onClick={() => openEditTask(task)}
                        className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)] cursor-pointer"
                        aria-label="Edit task"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteTask(task.id)}
                        className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
                        aria-label="Delete task"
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
      ) : Object.keys(eventsByDate).length === 0 ? (
        <SectionCard>
          <p className="py-10 text-center text-sm text-[var(--text-soft)]">
            No events scheduled yet. Tap &ldquo;+ Add Event&rdquo; to plan ahead.
          </p>
        </SectionCard>
      ) : (
        <div className="space-y-4">
          {Object.entries(eventsByDate)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([dateKey, dayEvents]) => (
              <SectionCard key={dateKey} title={formatShortDate(dateKey)}>
                <div className="space-y-2">
                  {dayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text)] truncate">{ev.title}</p>
                        <p className="text-xs text-[var(--text-soft)] capitalize">
                          {ev.start_time ? ev.start_time.slice(0, 5) : 'All day'}
                          {ev.end_time ? ` – ${ev.end_time.slice(0, 5)}` : ''} · {ev.category}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditEvent(ev)}
                          className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--surface)] hover:text-[var(--text)] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteEvent(ev.id)}
                          className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>
            ))}
        </div>
      )}

      {/* Task Modal */}
      <SlideOverModal
        open={taskModalOpen}
        title={editingTaskId ? 'Edit Task' : 'Add Task'}
        onClose={() => setTaskModalOpen(false)}
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-muted)] block">Title</label>
            <input
              type="text"
              required
              autoFocus
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="What needs to be done?"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)] block">Due date</label>
              <input
                type="date"
                value={taskDueDate}
                onChange={(e) => setTaskDueDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)] block">Priority</label>
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-muted)] block">Notes</label>
            <textarea
              rows={3}
              value={taskNotes}
              onChange={(e) => setTaskNotes(e.target.value)}
              placeholder="Optional details…"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <button
            type="submit"
            disabled={savingTask}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {savingTask ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {editingTaskId ? 'Save Changes' : 'Add Task'}
          </button>
        </form>
      </SlideOverModal>

      {/* Event Modal */}
      <SlideOverModal
        open={eventModalOpen}
        title={editingEventId ? 'Edit Event' : 'Add Event'}
        onClose={() => setEventModalOpen(false)}
      >
        <form onSubmit={handleSaveEvent} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-muted)] block">Event title</label>
            <input
              type="text"
              required
              autoFocus
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
              placeholder="e.g. Dentist appointment"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)] block">Date</label>
              <input
                type="date"
                required
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)] block">Category</label>
              <input
                type="text"
                value={evCategory}
                onChange={(e) => setEvCategory(e.target.value)}
                placeholder="general"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)] block">Start time</label>
              <input
                type="time"
                value={evStart}
                onChange={(e) => setEvStart(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)] block">End time</label>
              <input
                type="time"
                value={evEnd}
                onChange={(e) => setEvEnd(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-muted)] block">Description</label>
            <textarea
              rows={2}
              value={evDescription}
              onChange={(e) => setEvDescription(e.target.value)}
              placeholder="Optional notes…"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <button
            type="submit"
            disabled={savingEvent}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {savingEvent ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {editingEventId ? 'Save Event' : 'Add Event'}
          </button>
        </form>
      </SlideOverModal>
    </div>
  );
}
