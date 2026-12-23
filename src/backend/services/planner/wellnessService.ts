import { supabase } from '../../lib/supabase.js';
import type { WellnessLog } from '../../types/database.js';
import { formatPlannerError, requireAuthenticatedUserId } from './plannerHelpers.js';

export type ListWellnessLogsFilters = {
  startDate?: string;
  endDate?: string;
};

export type WellnessLogUpsertData = {
  water_glasses?: number;
  sleep_hours?: number | null;
  workout_summary?: string | null;
  meal_notes?: string | null;
  mood?: string | null;
  wellness_notes?: string | null;
};

export async function listWellnessLogs(
  filters: ListWellnessLogsFilters = {}
): Promise<WellnessLog[]> {
  let query = supabase
    .from('wellness_logs')
    .select('*')
    .order('log_date', { ascending: false });

  if (filters.startDate) {
    query = query.gte('log_date', filters.startDate);
  }

  if (filters.endDate) {
    query = query.lte('log_date', filters.endDate);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatPlannerError('load wellness logs', error));
  }

  return data;
}

export async function getWellnessLogByDate(logDate: string): Promise<WellnessLog | null> {
  const userId = await requireAuthenticatedUserId();

  const { data, error } = await supabase
    .from('wellness_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', logDate)
    .maybeSingle();

  if (error) {
    throw new Error(formatPlannerError('load wellness log', error));
  }

  return data;
}

/**
 * Upserts a daily wellness log by `(user_id, log_date)` for smooth autosaving.
 */
export async function upsertWellnessLog(
  logDate: string,
  data: WellnessLogUpsertData
): Promise<WellnessLog> {
  const userId = await requireAuthenticatedUserId();

  const { data: saved, error } = await supabase
    .from('wellness_logs')
    .upsert(
      {
        user_id: userId,
        log_date: logDate,
        ...data,
      },
      { onConflict: 'user_id,log_date' }
    )
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('save wellness log', error));
  }

  return saved;
}

export async function deleteWellnessLog(id: string): Promise<void> {
  const { error } = await supabase.from('wellness_logs').delete().eq('id', id);

  if (error) {
    throw new Error(formatPlannerError('delete wellness log', error));
  }
}
