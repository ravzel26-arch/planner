import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Loader2, NotebookPen, Trash2 } from 'lucide-react';
import {
  createJournalEntry,
  createPersonalNote,
  deleteJournalEntry,
  deletePersonalNote,
  listJournalEntries,
  listPersonalNotes,
  type JournalEntry,
  type PersonalNote,
  type PersonalNoteCategory,
} from '@backend/index';
import { formatShortDate, getTodayDateString } from '../../lib/dateUtils';
import { ModuleHeader } from '../../components/planner/ui/ModuleHeader';
import { SectionCard, SegmentedToggle, SummaryStrip } from '../../components/planner/ui/SectionCard';
import { SlideOverModal } from '../../components/planner/ui/SlideOverModal';

const NOTE_CATEGORIES: PersonalNoteCategory[] = ['note', 'travel', 'shopping', 'hobby', 'memory'];

export function PersonalLifePage() {
  const [tab, setTab] = useState<'journal' | 'notes'>('journal');
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<'all' | PersonalNoteCategory>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Journal Modal
  const [journalModalOpen, setJournalModalOpen] = useState(false);
  const [entryDate, setEntryDate] = useState(getTodayDateString());
  const [entryTitle, setEntryTitle] = useState('');
  const [entryMood, setEntryMood] = useState('');
  const [entryContent, setEntryContent] = useState('');
  const [savingEntry, setSavingEntry] = useState(false);

  // Note Modal
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteCategory, setNoteCategory] = useState<PersonalNoteCategory>('note');
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [journalData, notesData] = await Promise.all([
        listJournalEntries({ includeArchived: false }),
        listPersonalNotes({ includeArchived: false }),
      ]);
      setEntries(journalData);
      setNotes(notesData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load personal life records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleAddEntry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingEntry(true);
    try {
      const created = await createJournalEntry({
        entry_date: entryDate,
        title: entryTitle.trim() || null,
        mood: entryMood.trim() || null,
        content: entryContent,
      });
      setEntries((prev) => [created, ...prev]);
      setEntryTitle('');
      setEntryMood('');
      setEntryContent('');
      setJournalModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save journal entry.');
    } finally {
      setSavingEntry(false);
    }
  }

  async function handleDeleteEntry(id: string) {
    setEntries((prev) => prev.filter((item) => item.id !== id));
    try {
      await deleteJournalEntry(id);
    } catch (err) {
      void loadData();
      setError(err instanceof Error ? err.message : 'Unable to delete entry.');
    }
  }

  async function handleAddNote(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSavingNote(true);
    try {
      const created = await createPersonalNote({
        title: noteTitle,
        category: noteCategory,
        content: noteContent.trim() || null,
      });
      setNotes((prev) => [created, ...prev]);
      setNoteTitle('');
      setNoteContent('');
      setNoteModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save note.');
    } finally {
      setSavingNote(false);
    }
  }

  async function handleDeleteNote(id: string) {
    setNotes((prev) => prev.filter((item) => item.id !== id));
    try {
      await deletePersonalNote(id);
    } catch (err) {
      void loadData();
      setError(err instanceof Error ? err.message : 'Unable to delete note.');
    }
  }

  const visibleNotes = notes.filter((n) =>
    categoryFilter === 'all' ? true : n.category === categoryFilter
  );

  return (
    <div className="space-y-6">
      <ModuleHeader
        icon={<NotebookPen className="h-5 w-5" />}
        title="Personal Life"
        subtitle="A private space for journal reflections, travel lists, notes, and memories."
        actionLabel={tab === 'journal' ? 'New Entry' : 'New Note'}
        onAction={() => (tab === 'journal' ? setJournalModalOpen(true) : setNoteModalOpen(true))}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SummaryStrip
          items={[
            { label: 'Journal entries', value: String(entries.length), accent: true },
            { label: 'Notes', value: String(notes.length) },
          ]}
        />
        <SegmentedToggle
          options={[
            { value: 'journal', label: 'Journal' },
            { value: 'notes', label: 'Notes' },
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
          <span className="text-sm">Loading personal space…</span>
        </div>
      ) : tab === 'journal' ? (
        entries.length === 0 ? (
          <SectionCard>
            <p className="py-10 text-center text-sm text-[var(--text-soft)]">
              No journal entries yet. Tap &ldquo;+ New Entry&rdquo; to write your thoughts.
            </p>
          </SectionCard>
        ) : (
          <div className="space-y-4">
            {entries.map((entry) => (
              <SectionCard key={entry.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[var(--text-soft)]">
                      {formatShortDate(entry.entry_date)}
                      {entry.mood ? ` · ${entry.mood}` : ''}
                    </p>
                    {entry.title ? (
                      <h3 className="font-display text-lg text-[var(--text)] mt-0.5">
                        {entry.title}
                      </h3>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteEntry(entry.id)}
                    className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-sm text-[var(--text-muted)] whitespace-pre-wrap leading-relaxed">
                  {entry.content}
                </p>
              </SectionCard>
            ))}
          </div>
        )
      ) : (
        <SectionCard
          title="Personal Notes"
          action={
            <div className="flex flex-wrap gap-1.5">
              {(['all', ...NOTE_CATEGORIES] as const).map((cat) => (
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
          {visibleNotes.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-soft)]">
              No personal notes yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {visibleNotes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)] p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-medium capitalize text-[var(--accent)]">
                        {note.category}
                      </span>
                      <h3 className="text-sm font-semibold text-[var(--text)]">{note.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteNote(note.id)}
                      className="p-2 rounded-lg text-[var(--text-soft)] hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {note.content ? (
                    <p className="text-xs text-[var(--text-muted)] whitespace-pre-wrap leading-relaxed">
                      {note.content}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {/* Journal Modal */}
      <SlideOverModal open={journalModalOpen} title="New Journal Entry" onClose={() => setJournalModalOpen(false)}>
        <form onSubmit={handleAddEntry} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              required
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
            />
            <input
              type="text"
              value={entryMood}
              onChange={(e) => setEntryMood(e.target.value)}
              placeholder="Mood (optional)"
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>
          <input
            type="text"
            autoFocus
            value={entryTitle}
            onChange={(e) => setEntryTitle(e.target.value)}
            placeholder="Title (optional)"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
          <textarea
            required
            rows={5}
            value={entryContent}
            onChange={(e) => setEntryContent(e.target.value)}
            placeholder="Write freely about your day…"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={savingEntry}
            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {savingEntry ? 'Saving…' : 'Save Entry'}
          </button>
        </form>
      </SlideOverModal>

      {/* Note Modal */}
      <SlideOverModal open={noteModalOpen} title="New Personal Note" onClose={() => setNoteModalOpen(false)}>
        <form onSubmit={handleAddNote} className="space-y-4">
          <input
            type="text"
            required
            autoFocus
            value={noteTitle}
            onChange={(e) => setNoteTitle(e.target.value)}
            placeholder="Note title"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
          <select
            value={noteCategory}
            onChange={(e) => setNoteCategory(e.target.value as PersonalNoteCategory)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 py-2.5 text-sm capitalize outline-none focus:border-[var(--accent)]"
          >
            {NOTE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <textarea
            rows={4}
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="Packing list, shopping ideas, memories…"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={savingNote}
            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60 cursor-pointer"
          >
            {savingNote ? 'Saving…' : 'Save Note'}
          </button>
        </form>
      </SlideOverModal>
    </div>
  );
}
