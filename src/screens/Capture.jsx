import { useRef, useState } from 'react';
import { Button, Cup, Icon, TopBar } from '../components/ui.jsx';
import { isCloud, supabase } from '../lib/supabase.js';
import { shrink } from '../lib/image.js';
import { explain } from '../lib/errors.js';
import { linkProps, navigate } from '../lib/nav.js';

/** Photo du paquet (recto, verso) ou lien du torréfacteur → Claude remplit la fiche. */
export function Capture({ onRead, wishlist }) {
  const [shots, setShots] = useState([null, null]);
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const cancelled = useRef(false);
  const formPath = '/fiche' + (wishlist ? '?liste=1' : '');

  async function pick(i, file) {
    if (!file) return;
    setError('');
    try {
      const img = await shrink(file);
      setShots((s) => s.map((x, j) => (j === i ? img : x)));
    } catch {
      setError('Cette photo ne s’ouvre pas. Reprends-la.');
    }
  }

  async function read() {
    setBusy(true);
    setError('');
    cancelled.current = false;
    try {
      const images = shots.filter(Boolean).map(({ media_type, data }) => ({ media_type, data }));
      const { data, error: err } = await supabase.functions.invoke('lire-paquet', { body: { images, url: url.trim() || undefined } });
      if (cancelled.current) return;
      if (err) {
        let detail = err;
        try { detail = (await err.context?.json?.())?.error || err; } catch { /* corps illisible */ }
        throw new Error(typeof detail === 'string' ? detail : detail.message);
      }
      onRead(data.fiche, url.trim());
      navigate(formPath);
    } catch (e) {
      if (!cancelled.current) setError(explain(e));
    } finally {
      setBusy(false);
    }
  }

  if (busy) {
    return (
      <div className="reading" role="status">
        <Cup size={160} pour label="Un petit verre se remplit" />
        <p className="title">Claude lit l’étiquette…</p>
        <p className="muted">Une dizaine de secondes.</p>
        <Button variant="ghost" onClick={() => { cancelled.current = true; setBusy(false); }}>Annuler</Button>
      </div>
    );
  }

  const ready = shots.some(Boolean) || /^https?:\/\/\S+\.\S+/.test(url.trim());
  return (
    <>
      <TopBar fallback="/" title={wishlist ? 'Café à essayer' : 'Nouveau café'} />
      <section className="stack page-pad">
        <h1 className="display">Photographier le paquet</h1>
        <p className="muted">Le recto suffit souvent. Le verso aide pour la date de torréfaction, l’altitude et le process.</p>
        <div className="shots">
          {['Recto', 'Verso'].map((label, i) => (
            <label key={label} className={'shot' + (shots[i] ? ' filled' : '')}>
              <input type="file" accept="image/*" capture="environment" onChange={(e) => { pick(i, e.target.files[0]); e.target.value = ''; }} />
              {shots[i] ? <img src={shots[i].preview} alt={'Photo ' + label.toLowerCase()} /> : <Icon name="camera" size={30} />}
              <span className="cr-label">{shots[i] ? 'Reprendre le ' + label.toLowerCase() : label}</span>
            </label>
          ))}
        </div>
        <label className="field">
          <span className="cr-label">Ou le lien de la page du café</span>
          <input type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://torrefacteur.fr/guji-hambela" />
        </label>
        {!isCloud && <p className="card hint">La lecture des paquets passe par la base partagée, absente sur cette version. Remplis la fiche à la main.</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <Button size="lg" block disabled={!ready || !isCloud} onClick={read}>Lire le paquet</Button>
        <Button variant="ghost" size="lg" block {...linkProps(formPath)} href={formPath}>Remplir à la main</Button>
      </section>
    </>
  );
}
