import { supabase } from '../../lib/supabase.js';
import type { PlannerSettings, PlannerTheme, WeekStartDay } from '../../types/database.js';
import { formatPlannerError, requireAuthenticatedUserId } from './plannerHelpers.js';

export type PlannerSettingsUpdate = {
  theme?: PlannerTheme;
  week_starts_on?: WeekStartDay;
  default_view?: string;
};

/**
 * Fetches planner settings for the current user, auto-creating defaults if none exist.
 */
export async function getPlannerSettings(): Promise<PlannerSettings> {
  const userId = await requireAuthenticatedUserId();

  const { data, error } = await supabase
    .from('planner_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(formatPlannerError('load planner settings', error));
  }

  if (data) {
    return data;
  }

  const { data: created, error: createError } = await supabase
    .from('planner_settings')
    .insert({
      user_id: userId,
      theme: 'universal',
      week_starts_on: 'monday',
      default_view: 'daily',
    })
    .select('*')
    .single();

  if (createError) {
    throw new Error(formatPlannerError('initialize planner settings', createError));
  }

  return created;
}

/**
 * Updates planner settings for the current user (upserting defaults if missing).
 */
export async function updatePlannerSettings(
  updates: PlannerSettingsUpdate
): Promise<PlannerSettings> {
  const userId = await requireAuthenticatedUserId();

  const { data, error } = await supabase
    .from('planner_settings')
    .upsert(
      {
        user_id: userId,
        ...updates,
      },
      { onConflict: 'user_id' }
    )
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('update planner settings', error));
  }

  return data;
}
