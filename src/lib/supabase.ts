import { createClient } from '@supabase/supabase-js';

// Only the PUBLIC project address and PUBLIC (publishable) key belong here. They are
// designed to be in the browser. Never put a secret / service_role key in the website.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as
  | string
  | undefined;

export const authConfigured = Boolean(url && key);
export const supabase = authConfigured ? createClient(url!, key!) : null;
