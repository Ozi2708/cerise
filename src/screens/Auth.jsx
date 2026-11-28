import { useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { explain } from '../lib/errors.js';
import { Button, Cup, Segmented, useFeedback } from '../components/ui.jsx';

const redirect = () => window.location.origin + '/';

/** Connexion ou création de compte, par e-mail et mot de passe. */
export function Auth() {
  const { toast } = useFeedback();
  const [mode, setMode] = useState('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setError('');
    const address = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(address)) return setError('Cette adresse e-mail est invalide.');
    if (mode !== 'forgot' && password.length < 8) return setError('Choisis un mot de passe d’au moins 8 caractères.');
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error: err } = await supabase.auth.signUp({ email: address, password, options: { emailRedirectTo: redirect() } });
        if (err) throw err;
        // Adresse déjà inscrite : Supabase répond sans erreur mais sans identité.
        if (data.user && !data.user.identities?.length) throw new Error('already registered');
        if (!data.session) setSent({ kind: 'signup', email: address });
      } else if (mode === 'signin') {
        const { error: err } = await supabase.auth.signInWithPassword({ email: address, password });
        if (err) throw err;
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(address, { redirectTo: redirect() });
        if (err) throw err;
        setSent({ kind: 'reset', email: address });
      }
    } catch (err) {
      setError(explain(err));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    setBusy(true);
    const { error: err } = await supabase.auth.resend({ type: 'signup', email: sent.email, options: { emailRedirectTo: redirect() } });
    setBusy(false);
    toast(err ? explain(err) : 'Un nouveau lien est parti.', err ? 'error' : 'ok');
  }

  return (
    <main className="auth">
      <div className="auth-hero">
        <Cup size={170} pour steam label="Un espresso se remplit" />
        <h1 className="wordmark">Cerise</h1>
        <p className="muted">Le carnet de café de Manon et Valentin.</p>
      </div>

      {sent ? (
        <section className="card" role="status">
          <span className="cr-label">Regarde ta boîte mail</span>
          <p className="body-strong">
            {sent.kind === 'signup' ? `Un lien de confirmation est parti vers ${sent.email}.` : `Un lien pour choisir un nouveau mot de passe est parti vers ${sent.email}.`}
          </p>
          <p className="muted">Ouvre-le sur ce téléphone, il te ramène dans Cerise. Pense à regarder dans les indésirables.</p>
          <div className="row wrap">
            {sent.kind === 'signup' && <Button variant="ghost" onClick={resend} disabled={busy}>Renvoyer le lien</Button>}
            <Button variant="quiet" onClick={() => { setSent(null); setMode('signin'); }}>J’ai confirmé, me connecter</Button>
          </div>
        </section>
      ) : (
        <form className="stack" onSubmit={submit} noValidate>
          <Segmented label="Compte" value={mode === 'forgot' ? 'signin' : mode} onChange={(m) => { setMode(m); setError(''); }}
            options={[{ label: 'Créer mon compte', value: 'signup' }, { label: 'J’ai un compte', value: 'signin' }]} />
          <label className="field">
            <span className="cr-label">E-mail</span>
            <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="toi@exemple.fr" />
          </label>
          {mode !== 'forgot' && (
            <label className="field">
              <span className="cr-label">Mot de passe</span>
              <input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
              {mode === 'signup' && <span className="muted">8 caractères minimum.</span>}
            </label>
          )}
          {error && <p className="error" role="alert">{error}</p>}
          <Button type="submit" size="lg" block disabled={busy}>
            {busy ? 'Un instant…' : mode === 'signup' ? 'Créer mon compte' : mode === 'signin' ? 'Me connecter' : 'Recevoir le lien'}
          </Button>
          {mode === 'signin' && <Button variant="quiet" onClick={() => setMode('forgot')}>Mot de passe oublié ?</Button>}
          {mode === 'forgot' && <Button variant="quiet" onClick={() => setMode('signin')}>Retour à la connexion</Button>}
        </form>
      )}
    </main>
  );
}

/** Nouveau mot de passe, après le lien reçu par e-mail. */
export function NewPassword({ onDone }) {
  const { toast } = useFeedback();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    if (password.length < 8) return setError('Choisis un mot de passe d’au moins 8 caractères.');
    const { error: err } = await supabase.auth.updateUser({ password });
    if (err) return setError(explain(err));
    toast('Mot de passe changé.');
    onDone();
  }
  return (
    <main className="auth">
      <h1 className="display">Nouveau mot de passe</h1>
      <form className="stack" onSubmit={submit}>
        <label className="field">
          <span className="cr-label">Mot de passe</span>
          <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <Button type="submit" size="lg" block>Enregistrer</Button>
        <Button variant="quiet" onClick={onDone}>Plus tard</Button>
      </form>
    </main>
  );
}
