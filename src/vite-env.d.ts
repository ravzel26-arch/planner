/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string;
  readonly VITE_SUPABASE_ANON_KEY: string;
  readonly VITE_PLANNORA_UPI_ID: string;
  readonly VITE_PLANNORA_UPI_NAME: string;
  readonly VITE_NORMAL_PLANNER_PRICE_INR: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
