import { supabase } from '../../lib/supabase.js';
import type { CalendarEvent, Task, TaskPriority } from '../../types/database.js';
import { formatPlannerError, requireAuthenticatedUserId } from './plannerHelpers.js';

export type ListTasksFilters = {
  includeArchived?: boolean;
  dueDate?: string;
};

export type CreateTaskInput = {
  title: string;
  notes?: string | null;
  due_date?: string | null;
  priority?: TaskPriority;
};

export type UpdateTaskInput = {
  title?: string;
  notes?: string | null;
  due_date?: string | null;
  priority?: TaskPriority;
  is_completed?: boolean;
  is_archived?: boolean;
};

export type ListCalendarEventsFilters = {
  startDate?: string;
  endDate?: string;
};

export type CreateCalendarEventInput = {
  title: string;
  description?: string | null;
  event_date: string;
  start_time?: string | null;
  end_time?: string | null;
  category?: string;
};

export type UpdateCalendarEventInput = {
  title?: string;
  description?: string | null;
  event_date?: string;
  start_time?: string | null;
  end_time?: string | null;
  category?: string;
};

export async function listTasks(filters: ListTasksFilters = {}): Promise<Task[]> {
  let query = supabase
    .from('tasks')
    .select('*')
    .order('due_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (!filters.includeArchived) {
    query = query.eq('is_archived', false);
  }

  if (filters.dueDate) {
    query = query.eq('due_date', filters.dueDate);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatPlannerError('load tasks', error));
  }

  return data;
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const userId = await requireAuthenticatedUserId();
  const title = input.title.trim();
  if (!title) {
    throw new Error('Task title is required.');
  }

  const { data, error } = await supabase
    .from('tasks')
    .insert({
      user_id: userId,
      title,
      notes: input.notes ?? null,
      due_date: input.due_date ?? null,
      priority: input.priority ?? 'medium',
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('create task', error));
  }

  return data;
}

export async function updateTask(id: string, updates: UpdateTaskInput): Promise<Task> {
  const payload: UpdateTaskInput = { ...updates };
  if (typeof payload.title === 'string') {
    payload.title = payload.title.trim();
    if (!payload.title) {
      throw new Error('Task title cannot be empty.');
    }
  }

  const { data, error } = await supabase
    .from('tasks')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('update task', error));
  }

  return data;
}

export async function toggleTaskComplete(id: string, isCompleted: boolean): Promise<Task> {
  return updateTask(id, { is_completed: isCompleted });
}

export async function archiveTask(id: string, isArchived = true): Promise<Task> {
  return updateTask(id, { is_archived: isArchived });
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase.from('tasks').delete().eq('id', id);

  if (error) {
    throw new Error(formatPlannerError('delete task', error));
  }
}

export async function listCalendarEvents(
  filters: ListCalendarEventsFilters = {}
): Promise<CalendarEvent[]> {
  let query = supabase
    .from('calendar_events')
    .select('*')
    .order('event_date', { ascending: true })
    .order('start_time', { ascending: true, nullsFirst: false });

  if (filters.startDate) {
    query = query.gte('event_date', filters.startDate);
  }

  if (filters.endDate) {
    query = query.lte('event_date', filters.endDate);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatPlannerError('load calendar events', error));
  }

  return data;
}

export async function createCalendarEvent(
  input: CreateCalendarEventInput
): Promise<CalendarEvent> {
  const userId = await requireAuthenticatedUserId();
  const title = input.title.trim();
  if (!title) {
    throw new Error('Event title is required.');
  }

  const { data, error } = await supabase
    .from('calendar_events')
    .insert({
      user_id: userId,
      title,
      description: input.description ?? null,
      event_date: input.event_date,
      start_time: input.start_time ?? null,
      end_time: input.end_time ?? null,
      category: input.category?.trim() || 'general',
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('create calendar event', error));
  }

  return data;
}

export async function updateCalendarEvent(
  id: string,
  updates: UpdateCalendarEventInput
): Promise<CalendarEvent> {
  const payload: UpdateCalendarEventInput = { ...updates };
  if (typeof payload.title === 'string') {
    payload.title = payload.title.trim();
    if (!payload.title) {
      throw new Error('Event title cannot be empty.');
    }
  }

  const { data, error } = await supabase
    .from('calendar_events')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('update calendar event', error));
  }

  return data;
}

export async function deleteCalendarEvent(id: string): Promise<void> {
  const { error } = await supabase.from('calendar_events').delete().eq('id', id);

  if (error) {
    throw new Error(formatPlannerError('delete calendar event', error));
  }
}
