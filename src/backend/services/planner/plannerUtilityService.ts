import { supabase } from '../../lib/supabase.js';
import type {
  Budget,
  CalendarEvent,
  FinanceTransaction,
  Goal,
  Habit,
  HabitLog,
  JournalEntry,
  PersonalCare,
  PersonalNote,
  PlannerSettings,
  Project,
  SkincareRoutine,
  Task,
  WellnessLog,
} from '../../types/database.js';
import { formatPlannerError, requireAuthenticatedUserId } from './plannerHelpers.js';

export type PlannerSearchResults = {
  query: string;
  tasks: Task[];
  calendarEvents: CalendarEvent[];
  goals: Goal[];
  projects: Project[];
  journalEntries: JournalEntry[];
  personalNotes: PersonalNote[];
};

export type PlannerBackupExport = {
  exportedAt: string;
  userId: string;
  version: '1.0';
  data: {
    plannerSettings: PlannerSettings | null;
    tasks: Task[];
    calendarEvents: CalendarEvent[];
    goals: Goal[];
    habits: Habit[];
    habitLogs: HabitLog[];
    skincareRoutines: SkincareRoutine[];
    personalCare: PersonalCare[];
    wellnessLogs: WellnessLog[];
    financeTransactions: FinanceTransaction[];
    budgets: Budget[];
    projects: Project[];
    journalEntries: JournalEntry[];
    personalNotes: PersonalNote[];
  };
};

function sanitizeIlikePattern(query: string): string {
  const escaped = query.trim().replace(/[%_\\]/g, '\\$&');
  return `%${escaped}%`;
}

/**
 * Performs a case-insensitive search across tasks, calendar events, goals,
 * projects, journal entries, and personal notes.
 */
export async function searchPlannerContent(query: string): Promise<PlannerSearchResults> {
  const trimmed = query.trim();
  if (!trimmed) {
    return {
      query: '',
      tasks: [],
      calendarEvents: [],
      goals: [],
      projects: [],
      journalEntries: [],
      personalNotes: [],
    };
  }

  await requireAuthenticatedUserId();
  const pattern = sanitizeIlikePattern(trimmed);

  const [tasksRes, eventsRes, goalsRes, projectsRes, journalRes, notesRes] = await Promise.all([
    supabase
      .from('tasks')
      .select('*')
      .or(`title.ilike.${pattern},notes.ilike.${pattern}`)
      .order('updated_at', { ascending: false }),
    supabase
      .from('calendar_events')
      .select('*')
      .or(`title.ilike.${pattern},description.ilike.${pattern}`)
      .order('event_date', { ascending: false }),
    supabase
      .from('goals')
      .select('*')
      .or(`title.ilike.${pattern},description.ilike.${pattern}`)
      .order('updated_at', { ascending: false }),
    supabase
      .from('projects')
      .select('*')
      .or(`title.ilike.${pattern},description.ilike.${pattern},client_or_subject.ilike.${pattern}`)
      .order('updated_at', { ascending: false }),
    supabase
      .from('journal_entries')
      .select('*')
      .or(`title.ilike.${pattern},content.ilike.${pattern}`)
      .order('entry_date', { ascending: false }),
    supabase
      .from('personal_notes')
      .select('*')
      .or(`title.ilike.${pattern},content.ilike.${pattern}`)
      .order('updated_at', { ascending: false }),
  ]);

  if (tasksRes.error) throw new Error(formatPlannerError('search tasks', tasksRes.error));
  if (eventsRes.error) {
    throw new Error(formatPlannerError('search calendar events', eventsRes.error));
  }
  if (goalsRes.error) throw new Error(formatPlannerError('search goals', goalsRes.error));
  if (projectsRes.error) throw new Error(formatPlannerError('search projects', projectsRes.error));
  if (journalRes.error) {
    throw new Error(formatPlannerError('search journal entries', journalRes.error));
  }
  if (notesRes.error) {
    throw new Error(formatPlannerError('search personal notes', notesRes.error));
  }

  return {
    query: trimmed,
    tasks: tasksRes.data,
    calendarEvents: eventsRes.data,
    goals: goalsRes.data,
    projects: projectsRes.data,
    journalEntries: journalRes.data,
    personalNotes: notesRes.data,
  };
}

/**
 * Exports all planner module data for the currently signed-in user as a JSON backup payload.
 */
export async function exportAllPlannerData(): Promise<PlannerBackupExport> {
  const userId = await requireAuthenticatedUserId();

  const [
    settingsRes,
    tasksRes,
    eventsRes,
    goalsRes,
    habitsRes,
    habitLogsRes,
    skincareRes,
    personalCareRes,
    wellnessRes,
    transactionsRes,
    budgetsRes,
    projectsRes,
    journalRes,
    notesRes,
  ] = await Promise.all([
    supabase.from('planner_settings').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('tasks').select('*').order('created_at', { ascending: true }),
    supabase.from('calendar_events').select('*').order('event_date', { ascending: true }),
    supabase.from('goals').select('*').order('created_at', { ascending: true }),
    supabase.from('habits').select('*').order('created_at', { ascending: true }),
    supabase.from('habit_logs').select('*').order('log_date', { ascending: true }),
    supabase.from('skincare_routines').select('*').order('step_order', { ascending: true }),
    supabase.from('personal_care').select('*').order('created_at', { ascending: true }),
    supabase.from('wellness_logs').select('*').order('log_date', { ascending: true }),
    supabase.from('finance_transactions').select('*').order('transaction_date', { ascending: true }),
    supabase.from('budgets').select('*').order('month_key', { ascending: true }),
    supabase.from('projects').select('*').order('created_at', { ascending: true }),
    supabase.from('journal_entries').select('*').order('entry_date', { ascending: true }),
    supabase.from('personal_notes').select('*').order('created_at', { ascending: true }),
  ]);

  if (settingsRes.error) {
    throw new Error(formatPlannerError('export planner settings', settingsRes.error));
  }
  if (tasksRes.error) throw new Error(formatPlannerError('export tasks', tasksRes.error));
  if (eventsRes.error) {
    throw new Error(formatPlannerError('export calendar events', eventsRes.error));
  }
  if (goalsRes.error) throw new Error(formatPlannerError('export goals', goalsRes.error));
  if (habitsRes.error) throw new Error(formatPlannerError('export habits', habitsRes.error));
  if (habitLogsRes.error) {
    throw new Error(formatPlannerError('export habit logs', habitLogsRes.error));
  }
  if (skincareRes.error) {
    throw new Error(formatPlannerError('export skincare routines', skincareRes.error));
  }
  if (personalCareRes.error) {
    throw new Error(formatPlannerError('export personal care items', personalCareRes.error));
  }
  if (wellnessRes.error) {
    throw new Error(formatPlannerError('export wellness logs', wellnessRes.error));
  }
  if (transactionsRes.error) {
    throw new Error(formatPlannerError('export finance transactions', transactionsRes.error));
  }
  if (budgetsRes.error) throw new Error(formatPlannerError('export budgets', budgetsRes.error));
  if (projectsRes.error) throw new Error(formatPlannerError('export projects', projectsRes.error));
  if (journalRes.error) {
    throw new Error(formatPlannerError('export journal entries', journalRes.error));
  }
  if (notesRes.error) {
    throw new Error(formatPlannerError('export personal notes', notesRes.error));
  }

  return {
    exportedAt: new Date().toISOString(),
    userId,
    version: '1.0',
    data: {
      plannerSettings: settingsRes.data,
      tasks: tasksRes.data,
      calendarEvents: eventsRes.data,
      goals: goalsRes.data,
      habits: habitsRes.data,
      habitLogs: habitLogsRes.data,
      skincareRoutines: skincareRes.data,
      personalCare: personalCareRes.data,
      wellnessLogs: wellnessRes.data,
      financeTransactions: transactionsRes.data,
      budgets: budgetsRes.data,
      projects: projectsRes.data,
      journalEntries: journalRes.data,
      personalNotes: notesRes.data,
    },
  };
}
