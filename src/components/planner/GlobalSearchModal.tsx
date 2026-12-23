import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Search, X } from 'lucide-react';
import { searchPlannerContent, type PlannerSearchResults } from '@backend/index';

type GlobalSearchModalProps = {
  open: boolean;
  onClose: () => void;
};

export function GlobalSearchModal({ open, onClose }: GlobalSearchModalProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlannerSearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setResults(null);
      setError(null);
      return;
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults(null);
      setError(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError(null);
      void searchPlannerContent(trimmed)
        .then((res) => {
          if (!cancelled) setResults(res);
        })
        .catch((err) => {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : 'Search failed.');
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, query]);

  if (!open) return null;

  function go(path: string) {
    navigate(path);
    onClose();
  }

  const totalMatches = results
    ? results.tasks.length +
      results.calendarEvents.length +
      results.goals.length +
      results.projects.length +
      results.journalEntries.length +
      results.personalNotes.length
    : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/35 backdrop-blur-[2px] px-4 pt-[10vh]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[var(--surface)] border border-[var(--border)] overflow-hidden"
        style={{ borderRadius: 'var(--radius-card)', boxShadow: 'var(--shadow-md)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--text-soft)] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, events, goals, projects, journal, notes…"
            className="w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--text-soft)] outline-none"
          />
          {loading ? <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)] shrink-0" /> : null}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1 rounded-lg text-[var(--text-soft)] hover:text-[var(--text)] hover:bg-[var(--surface-muted)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {error ? (
            <p className="px-2 py-4 text-sm text-[var(--danger-text)]">{error}</p>
          ) : !query.trim() ? (
            <p className="px-2 py-6 text-center text-sm text-[var(--text-soft)]">
              Start typing to search across all your planner modules.
            </p>
          ) : results && totalMatches === 0 && !loading ? (
            <p className="px-2 py-6 text-center text-sm text-[var(--text-soft)]">
              No matches found for &ldquo;{results.query}&rdquo;.
            </p>
          ) : results ? (
            <>
              {results.tasks.length > 0 ? (
                <SearchGroup
                  label="Tasks"
                  items={results.tasks.map((t) => ({ id: t.id, title: t.title, meta: t.due_date ?? t.priority }))}
                  onSelect={() => go('/planner/planning')}
                />
              ) : null}
              {results.calendarEvents.length > 0 ? (
                <SearchGroup
                  label="Calendar Events"
                  items={results.calendarEvents.map((e) => ({ id: e.id, title: e.title, meta: e.event_date }))}
                  onSelect={() => go('/planner/planning')}
                />
              ) : null}
              {results.goals.length > 0 ? (
                <SearchGroup
                  label="Goals"
                  items={results.goals.map((g) => ({
                    id: g.id,
                    title: g.title,
                    meta: `${g.progress_percent}%`,
                  }))}
                  onSelect={() => go('/planner/goals-habits')}
                />
              ) : null}
              {results.projects.length > 0 ? (
                <SearchGroup
                  label="Work, Business & Study"
                  items={results.projects.map((p) => ({ id: p.id, title: p.title, meta: p.area }))}
                  onSelect={() => go('/planner/work-study')}
                />
              ) : null}
              {results.journalEntries.length > 0 ? (
                <SearchGroup
                  label="Journal"
                  items={results.journalEntries.map((j) => ({
                    id: j.id,
                    title: j.title || j.content.slice(0, 60),
                    meta: j.entry_date,
                  }))}
                  onSelect={() => go('/planner/personal')}
                />
              ) : null}
              {results.personalNotes.length > 0 ? (
                <SearchGroup
                  label="Personal Notes"
                  items={results.personalNotes.map((n) => ({
                    id: n.id,
                    title: n.title,
                    meta: n.category,
                  }))}
                  onSelect={() => go('/planner/personal')}
                />
              ) : null}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function SearchGroup({
  label,
  items,
  onSelect,
}: {
  label: string;
  items: { id: string; title: string; meta: string }[];
  onSelect: () => void;
}) {
  return (
    <div className="space-y-1">
      <p className="px-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--text-soft)]">
        {label}
      </p>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={onSelect}
          className="w-full flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left text-sm hover:bg-[var(--surface-muted)] transition cursor-pointer"
        >
          <span className="truncate text-[var(--text)]">{item.title}</span>
          <span className="shrink-0 text-xs text-[var(--text-soft)]">{item.meta}</span>
        </button>
      ))}
    </div>
  );
}
