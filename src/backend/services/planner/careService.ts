import { supabase } from '../../lib/supabase.js';
import type {
  PersonalCare,
  PersonalCareCategory,
  SkincareRoutine,
  SkincareRoutineType,
} from '../../types/database.js';
import { formatPlannerError, requireAuthenticatedUserId } from './plannerHelpers.js';

export type CreateSkincareStepInput = {
  routine_type: SkincareRoutineType;
  step_order?: number;
  product_name: string;
  notes?: string | null;
  is_active?: boolean;
};

export type UpdateSkincareStepInput = {
  routine_type?: SkincareRoutineType;
  step_order?: number;
  product_name?: string;
  notes?: string | null;
  is_active?: boolean;
};

export type CreatePersonalCareInput = {
  category?: PersonalCareCategory;
  title: string;
  frequency?: string | null;
  notes?: string | null;
  last_done_date?: string | null;
  next_due_date?: string | null;
};

export type UpdatePersonalCareInput = {
  category?: PersonalCareCategory;
  title?: string;
  frequency?: string | null;
  notes?: string | null;
  last_done_date?: string | null;
  next_due_date?: string | null;
};

export async function listSkincareRoutines(
  routineType?: SkincareRoutineType
): Promise<SkincareRoutine[]> {
  let query = supabase
    .from('skincare_routines')
    .select('*')
    .order('routine_type', { ascending: true })
    .order('step_order', { ascending: true });

  if (routineType) {
    query = query.eq('routine_type', routineType);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatPlannerError('load skincare routines', error));
  }

  return data;
}

export async function createSkincareStep(
  input: CreateSkincareStepInput
): Promise<SkincareRoutine> {
  const userId = await requireAuthenticatedUserId();
  const productName = input.product_name.trim();
  if (!productName) {
    throw new Error('Product name is required.');
  }

  const { data, error } = await supabase
    .from('skincare_routines')
    .insert({
      user_id: userId,
      routine_type: input.routine_type,
      step_order: input.step_order ?? 1,
      product_name: productName,
      notes: input.notes ?? null,
      is_active: input.is_active ?? true,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('create skincare step', error));
  }

  return data;
}

export async function updateSkincareStep(
  id: string,
  updates: UpdateSkincareStepInput
): Promise<SkincareRoutine> {
  const payload: UpdateSkincareStepInput = { ...updates };
  if (typeof payload.product_name === 'string') {
    payload.product_name = payload.product_name.trim();
    if (!payload.product_name) {
      throw new Error('Product name cannot be empty.');
    }
  }

  const { data, error } = await supabase
    .from('skincare_routines')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('update skincare step', error));
  }

  return data;
}

export async function deleteSkincareStep(id: string): Promise<void> {
  const { error } = await supabase.from('skincare_routines').delete().eq('id', id);

  if (error) {
    throw new Error(formatPlannerError('delete skincare step', error));
  }
}

export async function listPersonalCare(
  category?: PersonalCareCategory
): Promise<PersonalCare[]> {
  let query = supabase
    .from('personal_care')
    .select('*')
    .order('next_due_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });

  if (category) {
    query = query.eq('category', category);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(formatPlannerError('load personal care items', error));
  }

  return data;
}

export async function createPersonalCareItem(
  input: CreatePersonalCareInput
): Promise<PersonalCare> {
  const userId = await requireAuthenticatedUserId();
  const title = input.title.trim();
  if (!title) {
    throw new Error('Title is required.');
  }

  const { data, error } = await supabase
    .from('personal_care')
    .insert({
      user_id: userId,
      category: input.category ?? 'haircare',
      title,
      frequency: input.frequency ?? null,
      notes: input.notes ?? null,
      last_done_date: input.last_done_date ?? null,
      next_due_date: input.next_due_date ?? null,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('create personal care item', error));
  }

  return data;
}

export async function updatePersonalCareItem(
  id: string,
  updates: UpdatePersonalCareInput
): Promise<PersonalCare> {
  const payload: UpdatePersonalCareInput = { ...updates };
  if (typeof payload.title === 'string') {
    payload.title = payload.title.trim();
    if (!payload.title) {
      throw new Error('Title cannot be empty.');
    }
  }

  const { data, error } = await supabase
    .from('personal_care')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(formatPlannerError('update personal care item', error));
  }

  return data;
}

export async function deletePersonalCareItem(id: string): Promise<void> {
  const { error } = await supabase.from('personal_care').delete().eq('id', id);

  if (error) {
    throw new Error(formatPlannerError('delete personal care item', error));
  }
}
