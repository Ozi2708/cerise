import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { explain } from '../lib/errors.js';
import { navigate } from '../lib/nav.js';
import { Button, DuoCups, PersonDot, useFeedback } from '../components/ui.jsx';
import { NAMES, other } from '../model.js';

export const JOIN_KEY = 'cerise.join';
export const pendingCode = () => { try { return localStorage.getItem(JOIN_KEY) || ''; } catch { return ''; } };
export const clearPendingCode = () => { try { localStorage.removeItem(JOIN_KEY); } catch { /* rien */ } };

/** Premier lancement : créer le carnet ou rejoindre celui de l'autre avec son code. */
export function Pair({ email, onPaired, onSignOut }) {
  const { toast } = useFeedback();
  const [mode, setMode] = useState(pendingCode() ? 'join' : 'choose');
  const [code, setCode] = useState(pendingCode());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function create(person) {
    setBusy(true);
    setError('');
    const { error: err } = await supabase.rpc('create_notebook', { p_person: person });
    setBusy(false);
    if (err) return setError(explain(err));
    navigate('/inviter', { replace: true });
    onPaired();
  }
  async function join(e) {
    e?.preventDefault();
    setBusy(true);
    setError('');
    const { data, error: err } = await supabase.rpc('join_notebook', { p_code: code });
    setBusy(false);
    if (err) return setError(explain(err));
    clearPendingCode();
    toast(`Bienvenue dans le carnet, ${NAMES[data]}.`);
    navigate('/', { replace: true });
    onPaired();
  }

  return (
    <main className="auth">
      <DuoCups left={{ person: 'valentin', items: [] }} right={{ person: 'manon', items: [] }} shared={['Un carnet', 'pour deux']} />
      <p className="muted center">Connecté avec {email}</p>
      {mode === 'choose' && (
        <section className="stack">
          <h1 className="display">Votre carnet</h1>
          <p>Un seul carnet pour vous deux. Si l’autre utilise déjà Cerise, rejoins son carnet avec son code : vous aurez les mêmes cafés.</p>
          <Button size="lg" block onClick={() => setMode('join')}>J’ai un code d’invitation</Button>
          <span className="cr-label">Personne n’a encore de carnet ? Crée-le</span>
          <div className="pick-person">
            {['valentin', 'manon'].map((p) => (
              <button key={p} type="button" className="card person-card" disabled={busy} onClick={() => create(p)}>
                <PersonDot person={p} />
                <span className="muted">Créer le carnet</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {mode === 'join' && (
        <form className="stack" onSubmit={join}>
          <h1 className="display">Rejoindre le carnet</h1>
          <label className="field">
            <span className="cr-label">Code à 6 caractères</span>
            <input className="code-input" value={code} maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck="false"
              onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="8YA3DB" />
          </label>
          <Button type="submit" size="lg" block disabled={busy || code.replace(/\s/g, '').length < 6}>{busy ? 'Un instant…' : 'Rejoindre'}</Button>
          <Button variant="quiet" onClick={() => setMode('choose')}>Je n’ai pas de code : créer le carnet</Button>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <Button variant="quiet" onClick={onSignOut}>Changer de compte</Button>
    </main>
  );
}

/**
 * Rejoindre le carnet de l'autre quand on en a créé un par erreur : proposé tant que son propre carnet
 * est vide et qu'on y est seul. Le carnet vide est supprimé, on retrouve les cafés de l'autre.
 */
export function JoinCard({ me, onJoined }) {
  const { toast } = useFeedback();
  const partner = other(me);
  const [code, setCode] = useState(pendingCode());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function join(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { data, error: err } = await supabase.rpc('join_notebook', { p_code: code });
    if (err) { setBusy(false); return setError(explain(err)); }
    clearPendingCode();
    toast(`Carnet rejoint. Bienvenue, ${NAMES[data]}.`);
    navigate('/', { replace: true });
    await onJoined?.();
  }
  return (
    <form className="card stack tight" onSubmit={join}>
      <span className="cr-label">{NAMES[partner]} a déjà un carnet ?</span>
      <p className="muted">Entre son code pour rejoindre son carnet et retrouver ses cafés. Ton carnet vide sera supprimé.</p>
      <label className="field">
        <span className="cr-label">Code à 6 caractères</span>
        <input className="code-input" value={code} maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck="false"
          onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="8YA3DB" />
      </label>
      <Button type="submit" block disabled={busy || code.replace(/\s/g, '').length < 6}>{busy ? 'Un instant…' : `Rejoindre le carnet de ${NAMES[partner]}`}</Button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}

/** Le code à donner à l'autre, avec détection de son arrivée. */
export function Invite({ notebook, members, me, refresh }) {
  const { toast } = useFeedback();
  const partner = me === 'valentin' ? 'manon' : 'valentin';
  const joined = members.includes(partner);
  const link = `${location.origin}/rejoindre/${notebook.code}`;

  useEffect(() => {
    if (joined) return undefined;
    const t = setInterval(refresh, 4000);
    return () => clearInterval(t);
  }, [joined, refresh]);
  useEffect(() => { if (joined) toast(`${NAMES[partner]} a rejoint le carnet.`); }, [joined]); // eslint-disable-line react-hooks/exhaustive-deps

  async function share() {
    const text = `Rejoins notre carnet de café Cerise : ${link} (code ${notebook.code})`;
    try {
      if (navigator.share) await navigator.share({ title: 'Cerise', text, url: link });
      else { await navigator.clipboard.writeText(text); toast('Invitation copiée.'); }
    } catch { /* partage annulé */ }
  }

  return (
    <section className="stack center-text">
      <span className="cr-label">Inviter {NAMES[partner]}</span>
      {joined ? (
        <>
          <h1 className="display">{NAMES[partner]} est là</h1>
          <p>Vos tasses arrivent maintenant sur vos deux téléphones.</p>
          <Button size="lg" block onClick={() => navigate('/', { replace: true })}>Noter ma première tasse</Button>
        </>
      ) : (
        <>
          <h1 className="display">Donne ce code à {NAMES[partner]}</h1>
          <p className="code" aria-label={'Code ' + notebook.code.split('').join(' ')}>{notebook.code}</p>
          <p className="muted">{NAMES[partner]} crée son compte dans Cerise, touche « J’ai reçu un code » et le saisit. Ou envoie-lui le lien : le code s’y remplit tout seul.</p>
          <Button size="lg" block onClick={share}>Envoyer l’invitation</Button>
          <p className="muted waiting" role="status">En attente de {NAMES[partner]}…</p>
          <Button variant="quiet" onClick={() => navigate('/', { replace: true })}>Continuer sans attendre</Button>
        </>
      )}
    </section>
  );
}
