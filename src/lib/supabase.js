import { createClient } from '@supabase/supabase-js';

// Valeurs publiques par conception : la clé « publishable » identifie le projet et n'autorise rien
// à elle seule. La sécurité tient aux règles RLS de supabase/migrations.
const DEFAULT_URL = 'https://ariirdroxnxiirwfdlbo.supabase.co';
const DEFAULT_KEY = 'sb_publishable_WkXQUKxSQTKGosgl-eO_3Q_8ZtWYDKJ';

/** Une barre oblique finale ou un chemin collé par erreur cassent les appels : on garde l'origine. */
function normalizeUrl(raw) {
  const value = raw?.trim();
  if (!value) return undefined;
  try { return new URL(value).origin; } catch { return undefined; }
}

const env = import.meta.env;
// VITE_LOCAL=1 force le mode « sur cet appareil », sans compte (démo, tests).
const local = env.VITE_LOCAL === '1';
export const url = local ? undefined : normalizeUrl(env.VITE_SUPABASE_URL || DEFAULT_URL);
const key = (env.VITE_SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_ANON_KEY || DEFAULT_KEY).trim();

export const isCloud = Boolean(url && key);
export const supabase = isCloud
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;
