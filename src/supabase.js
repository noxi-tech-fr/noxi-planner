import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Sans variables Supabase, l'appli tourne en « mode démo » (données dans le navigateur).
export const DEMO = !url || !key;
export const supabase = DEMO ? null : createClient(url, key);
