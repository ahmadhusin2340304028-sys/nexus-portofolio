import { createClient } from '@supabase/supabase-js';

const suppliedUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
// `VITE_SUPABASE_ANON_KEY` stays supported for existing deployments.
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

// The client expects the project URL, not the REST endpoint URL.  Accept a
// copied `/rest/v1` URL too, so configuration remains resilient.
const url = suppliedUrl?.trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');

export const configured = Boolean(url && key);
// Hanya anon key. Keamanan data dijaga oleh Row Level Security di database.
export const supabase = createClient(url ?? 'http://localhost:54321', key ?? 'missing-key');
