import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';

/** Session Supabase et appartenance au carnet (gardée en base, pas sur le téléphone). */
export function useSession() {
  const [session, setSession] = useState(undefined);
  const [member, setMember] = useState(undefined);
  const [recovery, setRecovery] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  const loadMember = useCallback(async () => {
    if (!userId) { setMember(undefined); return; }
    setError(null);
    const { data, error: e } = await supabase.from('members').select('notebook_id, person').eq('user_id', userId).maybeSingle();
    if (e) { setError(e); return; }
    // Même objet tant que rien ne change : le carnet ne se recharge pas pour rien.
    setMember((prev) => (prev && data && prev.notebook_id === data.notebook_id && prev.person === data.person ? prev : data || null));
  }, [userId]);
  useEffect(() => { loadMember(); }, [loadMember]);
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === 'visible') loadMember(); };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, [loadMember]);

  let status = 'loading';
  if (session === null) status = 'out';
  else if (session && error) status = 'error';
  else if (session && member === null) status = 'unpaired';
  else if (session && member) status = 'in';

  return {
    status, session, member, error, recovery,
    endRecovery: () => setRecovery(false),
    reloadMember: loadMember,
    signOut: async () => {
      await supabase.auth.signOut();
      try { Object.keys(localStorage).filter((k) => k.startsWith('cerise.cache.') || k === 'cerise.draft').forEach((k) => localStorage.removeItem(k)); } catch { /* rien */ }
    },
  };
}
