import { supabase } from '../../lib/supabase.js';
import type { Project, ProjectArea, ProjectStatus } from '../../types/database.js';
import { formatPlannerError, requireAuthenticatedUserId } from './plannerHelpers.js';

export type ListProjectsFilters = {
  area?: ProjectArea;
  status?: ProjectStatus;
};

export type CreateProjectInput = {
  area?: ProjectArea;
  title: string;
  description?: string | null;
  client_or_subject?: string | null;
  due_date?: string | null;
  status?: ProjectStatus;
};

export type UpdateProjectInput = {
  area?: ProjectArea;
  title?: string;
  description?: string | null;
  client_or_subject?: string | null;
  due_date?: string | null;
  status?: ProjectStatus;
};

export async function listProjects(filters: ListProjectsFilters = {}): Promise<Project[]> {
  let query = supabase
    .from('projects')
    .select('*')
    .order('due_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (filters.area) {
    query = query.eq('area', filters.area);
  }

  if (filters.status) {
    query = query.eq('status', filters.status);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatPlannerError('load projects', error));
  }

  return data;
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const userId = await requireAuthenticatedUserId();
  const title = input.title.trim();
  if (!title) {
    throw new Error('Project title is required.');
  }

  const { data, error } = await supabase
    .from('projects')
    .insert({
      user_id: userId,
      area: input.area ?? 'work',
      title,
      description: input.description ?? null,
      client_or_subject: input.client_or_subject ?? null,
      due_date: input.due_date ?? null,
      status: input.status ?? 'in_progress',
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('create project', error));
  }

  return data;
}

export async function updateProject(id: string, updates: UpdateProjectInput): Promise<Project> {
  const payload: UpdateProjectInput = { ...updates };
  if (typeof payload.title === 'string') {
    payload.title = payload.title.trim();
    if (!payload.title) {
      throw new Error('Project title cannot be empty.');
    }
  }

  const { data, error } = await supabase
    .from('projects')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('update project', error));
  }

  return data;
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await supabase.from('projects').delete().eq('id', id);

  if (error) {
    throw new Error(formatPlannerError('delete project', error));
  }
}
