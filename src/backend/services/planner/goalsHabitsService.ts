import { supabase } from '../../lib/supabase.js';
import type { Goal, GoalStatus, GoalTimeframe, Habit, HabitLog } from '../../types/database.js';
import { formatPlannerError, requireAuthenticatedUserId } from './plannerHelpers.js';

export type ListGoalsFilters = {
  status?: GoalStatus;
};

export type CreateGoalInput = {
  title: string;
  description?: string | null;
  timeframe?: GoalTimeframe;
  target_date?: string | null;
  progress_percent?: number;
  status?: GoalStatus;
};

export type UpdateGoalInput = {
  title?: string;
  description?: string | null;
  timeframe?: GoalTimeframe;
  target_date?: string | null;
  progress_percent?: number;
  status?: GoalStatus;
};

export type ListHabitsFilters = {
  includeArchived?: boolean;
};

export type CreateHabitInput = {
  title: string;
  frequency?: string;
  target_per_week?: number;
};

export type UpdateHabitInput = {
  title?: string;
  frequency?: string;
  target_per_week?: number;
  is_archived?: boolean;
};

export type ListHabitLogsFilters = {
  startDate: string;
  endDate: string;
};

export async function listGoals(filters: ListGoalsFilters = {}): Promise<Goal[]> {
  let query = supabase
    .from('goals')
    .select('*')
    .order('target_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (filters.status) {
    query = query.eq('status', filters.status);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatPlannerError('load goals', error));
  }

  return data;
}

export async function createGoal(input: CreateGoalInput): Promise<Goal> {
  const userId = await requireAuthenticatedUserId();
  const title = input.title.trim();
  if (!title) {
    throw new Error('Goal title is required.');
  }

  const { data, error } = await supabase
    .from('goals')
    .insert({
      user_id: userId,
      title,
      description: input.description ?? null,
      timeframe: input.timeframe ?? 'short_term',
      target_date: input.target_date ?? null,
      progress_percent: input.progress_percent ?? 0,
      status: input.status ?? 'active',
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('create goal', error));
  }

  return data;
}

export async function updateGoal(id: string, updates: UpdateGoalInput): Promise<Goal> {
  const payload: UpdateGoalInput = { ...updates };
  if (typeof payload.title === 'string') {
    payload.title = payload.title.trim();
    if (!payload.title) {
      throw new Error('Goal title cannot be empty.');
    }
  }

  const { data, error } = await supabase
    .from('goals')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('update goal', error));
  }

  return data;
}

export async function deleteGoal(id: string): Promise<void> {
  const { error } = await supabase.from('goals').delete().eq('id', id);

  if (error) {
    throw new Error(formatPlannerError('delete goal', error));
  }
}

export async function listHabits(filters: ListHabitsFilters = {}): Promise<Habit[]> {
  let query = supabase
    .from('habits')
    .select('*')
    .order('created_at', { ascending: false });

  if (!filters.includeArchived) {
    query = query.eq('is_archived', false);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatPlannerError('load habits', error));
  }

  return data;
}

export async function createHabit(input: CreateHabitInput): Promise<Habit> {
  const userId = await requireAuthenticatedUserId();
  const title = input.title.trim();
  if (!title) {
    throw new Error('Habit title is required.');
  }

  const { data, error } = await supabase
    .from('habits')
    .insert({
      user_id: userId,
      title,
      frequency: input.frequency?.trim() || 'daily',
      target_per_week: input.target_per_week ?? 7,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('create habit', error));
  }

  return data;
}

export async function updateHabit(id: string, updates: UpdateHabitInput): Promise<Habit> {
  const payload: UpdateHabitInput = { ...updates };
  if (typeof payload.title === 'string') {
    payload.title = payload.title.trim();
    if (!payload.title) {
      throw new Error('Habit title cannot be empty.');
    }
  }

  const { data, error } = await supabase
    .from('habits')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('update habit', error));
  }

  return data;
}

export async function deleteHabit(id: string): Promise<void> {
  const { error } = await supabase.from('habits').delete().eq('id', id);

  if (error) {
    throw new Error(formatPlannerError('delete habit', error));
  }
}

export async function listHabitLogs(filters: ListHabitLogsFilters): Promise<HabitLog[]> {
  const { data, error } = await supabase
    .from('habit_logs')
    .select('*')
    .gte('log_date', filters.startDate)
    .lte('log_date', filters.endDate)
    .order('log_date', { ascending: true });

  if (error) {
    throw new Error(formatPlannerError('load habit logs', error));
  }

  return data;
}

/**
 * Toggles daily completion for a habit.
 * Inserts a completed log if none exists; deletes the existing log if already logged.
 * Returns the created HabitLog when marked complete, or `null` when toggled off.
 */
export async function toggleHabitLog(habitId: string, logDate: string): Promise<HabitLog | null> {
  const userId = await requireAuthenticatedUserId();

  const { data: existing, error: lookupError } = await supabase
    .from('habit_logs')
    .select('*')
    .eq('habit_id', habitId)
    .eq('log_date', logDate)
    .maybeSingle();

  if (lookupError) {
    throw new Error(formatPlannerError('check habit log', lookupError));
  }

  if (existing) {
    const { error: deleteError } = await supabase
      .from('habit_logs')
      .delete()
      .eq('id', existing.id);

    if (deleteError) {
      throw new Error(formatPlannerError('uncheck habit', deleteError));
    }

    return null;
  }

  const { data: created, error: insertError } = await supabase
    .from('habit_logs')
    .upsert(
      {
        habit_id: habitId,
        user_id: userId,
        log_date: logDate,
        completed: true,
      },
      { onConflict: 'habit_id,log_date' }
    )
    .select('*')
    .single();

  if (insertError) {
    throw new Error(formatPlannerError('log habit completion', insertError));
  }

  return created;
}
