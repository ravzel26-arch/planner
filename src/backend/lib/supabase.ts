import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/database.js';

type EnvRecord = Record<string, string | undefined>;

function readEnv(key: string): string | undefined {
  const metaEnv = (import.meta as ImportMeta & { env?: EnvRecord }).env;
  if (metaEnv && typeof metaEnv[key] === 'string' && metaEnv[key].length > 0) {
    return metaEnv[key];
  }

  if (typeof process !== 'undefined' && process.env && typeof process.env[key] === 'string' && process.env[key].length > 0) {
    return process.env[key];
  }

  return undefined;
}

function getRequiredEnv(key: string): string {
  const value = readEnv(key);
  if (!value) {
    throw new Error(
      `Missing required environment variable "${key}". ` +
        `Copy backend/.env.example to backend/.env and set your Supabase project credentials.`
    );
  }
  return value;
}

export function createSupabaseClient(): SupabaseClient<Database> {
  const supabaseUrl = getRequiredEnv('VITE_SUPABASE_URL');
  const supabaseAnonKey = getRequiredEnv('VITE_SUPABASE_ANON_KEY');

  return createClient<Database>(supabaseUrl, supabaseAnonKey);
}

export const supabase: SupabaseClient<Database> = createSupabaseClient();
