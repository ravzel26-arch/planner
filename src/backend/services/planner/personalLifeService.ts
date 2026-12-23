import { supabase } from '../../lib/supabase.js';
import type {
  JournalEntry,
  PersonalNote,
  PersonalNoteCategory,
} from '../../types/database.js';
import { formatPlannerError, requireAuthenticatedUserId } from './plannerHelpers.js';

export type ListJournalEntriesFilters = {
  includeArchived?: boolean;
};

export type CreateJournalEntryInput = {
  entry_date: string;
  title?: string | null;
  content: string;
  mood?: string | null;
};

export type UpdateJournalEntryInput = {
  entry_date?: string;
  title?: string | null;
  content?: string;
  mood?: string | null;
  is_archived?: boolean;
};

export type ListPersonalNotesFilters = {
  category?: PersonalNoteCategory;
  includeArchived?: boolean;
};

export type CreatePersonalNoteInput = {
  category?: PersonalNoteCategory;
  title: string;
  content?: string | null;
};

export type UpdatePersonalNoteInput = {
  category?: PersonalNoteCategory;
  title?: string;
  content?: string | null;
  is_archived?: boolean;
};

export async function listJournalEntries(
  filters: ListJournalEntriesFilters = {}
): Promise<JournalEntry[]> {
  let query = supabase
    .from('journal_entries')
    .select('*')
    .order('entry_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (!filters.includeArchived) {
    query = query.eq('is_archived', false);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatPlannerError('load journal entries', error));
  }

  return data;
}

export async function createJournalEntry(
  input: CreateJournalEntryInput
): Promise<JournalEntry> {
  const userId = await requireAuthenticatedUserId();
  const content = input.content.trim();
  if (!content) {
    throw new Error('Journal entry content is required.');
  }

  const { data, error } = await supabase
    .from('journal_entries')
    .insert({
      user_id: userId,
      entry_date: input.entry_date,
      title: input.title ?? null,
      content,
      mood: input.mood ?? null,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('create journal entry', error));
  }

  return data;
}

export async function updateJournalEntry(
  id: string,
  updates: UpdateJournalEntryInput
): Promise<JournalEntry> {
  const payload: UpdateJournalEntryInput = { ...updates };
  if (typeof payload.content === 'string') {
    payload.content = payload.content.trim();
    if (!payload.content) {
      throw new Error('Journal entry content cannot be empty.');
    }
  }

  const { data, error } = await supabase
    .from('journal_entries')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('update journal entry', error));
  }

  return data;
}

export async function deleteJournalEntry(id: string): Promise<void> {
  const { error } = await supabase.from('journal_entries').delete().eq('id', id);

  if (error) {
    throw new Error(formatPlannerError('delete journal entry', error));
  }
}

export async function listPersonalNotes(
  filters: ListPersonalNotesFilters = {}
): Promise<PersonalNote[]> {
  let query = supabase
    .from('personal_notes')
    .select('*')
    .order('updated_at', { ascending: false });

  if (filters.category) {
    query = query.eq('category', filters.category);
  }

  if (!filters.includeArchived) {
    query = query.eq('is_archived', false);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatPlannerError('load personal notes', error));
  }

  return data;
}

export async function createPersonalNote(
  input: CreatePersonalNoteInput
): Promise<PersonalNote> {
  const userId = await requireAuthenticatedUserId();
  const title = input.title.trim();
  if (!title) {
    throw new Error('Note title is required.');
  }

  const { data, error } = await supabase
    .from('personal_notes')
    .insert({
      user_id: userId,
      category: input.category ?? 'note',
      title,
      content: input.content ?? null,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('create personal note', error));
  }

  return data;
}

export async function updatePersonalNote(
  id: string,
  updates: UpdatePersonalNoteInput
): Promise<PersonalNote> {
  const payload: UpdatePersonalNoteInput = { ...updates };
  if (typeof payload.title === 'string') {
    payload.title = payload.title.trim();
    if (!payload.title) {
      throw new Error('Note title cannot be empty.');
    }
  }

  const { data, error } = await supabase
    .from('personal_notes')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('update personal note', error));
  }

  return data;
}

export async function deletePersonalNote(id: string): Promise<void> {
  const { error } = await supabase.from('personal_notes').delete().eq('id', id);

  if (error) {
    throw new Error(formatPlannerError('delete personal note', error));
  }
}
