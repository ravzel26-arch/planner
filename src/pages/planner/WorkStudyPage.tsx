import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Briefcase, Check, Loader2, Trash2 } from 'lucide-react';
import {
  createProject,
  deleteProject,
  listProjects,
  updateProject,
  type Project,
  type ProjectArea,
  type ProjectStatus,
} from '@backend/index';
import { formatShortDate } from '../../lib/dateUtils';
import { ModuleHeader } from '../../components/planner/ui/ModuleHeader';
import { SectionCard, SummaryStrip } from '../../components/planner/ui/SectionCard';
import { SlideOverModal } from '../../components/planner/ui/SlideOverModal';

const AREAS: ProjectArea[] = ['work', 'business', 'study'];
const STATUSES: ProjectStatus[] = ['planned', 'in_progress', 'completed', 'archived'];

export function WorkStudyPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [areaFilter, setAreaFilter] = useState<'all' | ProjectArea>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [area, setArea] = useState<ProjectArea>('work');
  const [clientOrSubject, setClientOrSubject] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listProjects(areaFilter === 'all' ? {} : { area: areaFilter });
      setProjects(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load projects.');
    } finally {
      setLoading(false);
    }
  }, [areaFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await createProject({
        title,
        area,
        client_or_subject: clientOrSubject.trim() || null,
        due_date: dueDate || null,
        description: description.trim() || null,
      });
      setProjects((prev) => [created, ...prev]);
      setTitle('');
      setClientOrSubject('');
      setDueDate('');
      setDescription('');
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create project.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleComplete(project: Project) {
    const nextStatus: ProjectStatus = project.status === 'completed' ? 'in_progress' : 'completed';
    setProjects((prev) =>
      prev.map((p) => (p.id === project.id ? { ...p, status: nextStatus } : p))
    );
    try {
      await updateProject(project.id, { status: nextStatus });
    } catch (err) {
      void loadData();
      setError(err instanceof Error ? err.message : 'Unable to update project.');
    }
  }

  async function handleStatusChange(id: string, nextStatus: ProjectStatus) {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, status: nextStatus } : p)));
    try {
      await updateProject(id, { status: nextStatus });
    } catch (err) {
      void loadData();
      setError(err instanceof Error ? err.message : 'Unable to update status.');
    }
  }

  async function handleDelete(id: string) {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    try {
      await deleteProject(id);
    } catch (err) {
      void loadData();
      setError(err instanceof Error ? err.message : 'Unable to delete project.');
    }
  }

  const completedCount = projects.filter((p) => p.status === 'completed').length;
  const activeCount = projects.filter((p) => p.status === 'in_progress').length;

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon={<Briefcase className="h-5 w-5" />}
        title="Work, Business & Study"
        subtitle="Keep projects, clients, and study milestones organized in one view."
        actionLabel="Add Project"
        onAction={() => setModalOpen(true)}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SummaryStrip
          items={[
            { label: 'In progress', value: String(activeCount), accent: true },
            { label: 'Completed', value: String(completedCount) },
            { label: 'Total', value: String(projects.length) },
          ]}
        />
        <div className="flex flex-wrap gap-1.5">
          {(['all', ...AREAS] as const).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setAreaFilter(a)}
              className={`rounded-full border px-3.5 py-1 text-xs font-medium capitalize transition cursor-pointer ${
                areaFilter === a
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]'
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger-text)]">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-[var(--text-muted)] gap-2">
          <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
          <span className="text-sm">Loading projects…</span>
        </div>
      ) : projects.length === 0 ? (
        <SectionCard>
          <p className="py-10 text-center text-sm text-[var(--text-soft)]">
            No projects yet. Tap &ldquo;+ Add Project&rdquo; to get started.
          </p>
        </SectionCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((p) => {
            const done = p.status === 'completed';
            return (
              <SectionCard key={p.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => void handleToggleComplete(p)}
                      aria-label={`Toggle ${p.title} complete`}
                      className="flex h-10 w-10 -ml-2 -mt-1 shrink-0 items-center justify-center rounded-xl active:scale-90 transition cursor-pointer"
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition ${
                          done
                            ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                            : 'border-[var(--border-strong)] bg-[var(--surface)] text-transparent hover:border-[var(--accent)]'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      </span>
                    </button>
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium capitalize text-[var(--accent)]">
                          {p.area}
                        </span>
                        {p.client_or_subject ? (
                          <span className="text-xs text-[var(--text-soft)] truncate">
                            {p.client_or_subject}
                          </span>
                        ) : null}
                      </div>
                      <h3 className={`text-sm font-semibold ${done ? 'line-through text-[var(--text-soft)]' : 'text-[var(--text)]'}`}>
                        {p.title}
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDelete(p.id)}
                    className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {p.description ? (
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">{p.description}</p>
                ) : null}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-[var(--text-soft)]">
                    {p.due_date ? `Due ${formatShortDate(p.due_date)}` : 'No due date'}
                  </span>
                  <select
                    value={p.status}
                    onChange={(e) => void handleStatusChange(p.id, e.target.value as ProjectStatus)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-xs capitalize outline-none focus:border-[var(--accent)]"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </div>
              </SectionCard>
            );
          })}
        </div>
      )}

      <SlideOverModal open={modalOpen} title="Add Project" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAdd} className="space-y-4">
          <input
            type="text"
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Project or study milestone"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={area}
              onChange={(e) => setArea(e.target.value as ProjectArea)}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm capitalize outline-none focus:border-[var(--accent)]"
            >
              {AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <input
            type="text"
            value={clientOrSubject}
            onChange={(e) => setClientOrSubject(e.target.value)}
            placeholder="Client or subject (optional)"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Notes or scope…"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving…' : 'Add Project'}
          </button>
        </form>
      </SlideOverModal>
    </div>
  );
}
