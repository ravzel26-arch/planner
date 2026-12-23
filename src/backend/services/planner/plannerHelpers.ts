import { supabase } from '../../lib/supabase.js';

type ErrorLike = {
  message?: string;
  code?: string;
};

/**
 * Retrieves the currently authenticated Supabase user ID or throws a clear error.
 */
export async function requireAuthenticatedUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    throw new Error(formatPlannerError('verify your session', error));
  }

  const userId = data.user?.id;
  if (!userId) {
    throw new Error('You must be signed in to access your planner data.');
  }

  return userId;
}

/**
 * Formats Supabase/Postgres errors into readable frontend-friendly messages.
 */
export function formatPlannerError(action: string, error: ErrorLike): string {
  if (error.code === '42501') {
    return `Access denied while trying to ${action}. Ensure your planner subscription is active.`;
  }

  if (error.code === '23505') {
    return `A duplicate record already exists while trying to ${action}.`;
  }

  if (error.code === '23503') {
    return `A related record could not be found while trying to ${action}.`;
  }

  const detail = error.message?.trim();
  return detail ? `Failed to ${action}: ${detail}` : `Failed to ${action}. Please try again.`;
}

/**
 * Computes inclusive YYYY-MM-DD start and end dates for a given YYYY-MM month key.
 */
export function getMonthDateRange(monthKey: string): { startDate: string; endDate: string } {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(monthKey.trim());
  if (!match) {
    throw new Error('Invalid month format. Expected YYYY-MM.');
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  return {
    startDate: `${year}-${String(month).padStart(2, '0')}-01`,
    endDate: `${year}-${String(month).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
  };
}
