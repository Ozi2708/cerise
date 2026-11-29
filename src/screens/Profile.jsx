import { useState } from 'react';
import { Button, PersonDot, Segmented, TopBar, useFeedback, Icon } from '../components/ui.jsx';
import { Stepper } from '../components/rating.jsx';
import { NOTATION_MODES, NAMES, other } from '../model.js';
import { useInstall, isAndroid } from '../lib/install.js';
import { explain } from '../lib/errors.js';
import { linkProps } from '../lib/nav.js';
import { JoinCard } from './Pair.jsx';

const HIDE_INSTALL = 'cerise.install.hidden';

/** Installer Cerise sur l'écran d'accueil (Pixel : en un geste). */
export function InstallCard({ compact }) {
  const install = useInstall();
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem(HIDE_INSTALL) === '1'; } catch { return false; } });
  if (install.installed || (compact && hidden)) return null;
  const hide = () => { try { localStorage.setItem(HIDE_INSTALL, '1'); } catch { /* rien */ } setHidden(true); };
  return (
    <section className="card">
      <h2 className="body-strong">Installer Cerise sur ton téléphone</h2>
      <p className="muted">
        {install.canPrompt ? 'Elle s’ouvrira en plein écran depuis son icône, comme une vraie app.'
          : isAndroid() ? 'Dans Chrome, touche ⋮ en haut à droite, puis « Ajouter à l’écran d’accueil » et « Installer ».'
            : 'Ouvre cette page dans Chrome sur ton téléphone, puis ⋮ et « Ajouter à l’écran d’accueil ».'}
      </p>
      <div className="row wrap">
        {install.canPrompt && <Button onClick={install.prompt} icon={<Icon name="download" />}>Installer</Button>}
        {compact && <Button variant="quiet" onClick={hide}>Plus tard</Button>}
      </div>
    </section>
  );
}

export function Profile({ ctx, session }) {
  const { me, members, notebook, actions, data, mode, setMe, level, setLevel } = ctx;
  const { toast, confirm } = useFeedback();
  const [machine, setMachine] = useState(notebook.machine);
  const [steps, setSteps] = useState(notebook.grindSteps);
  const partner = other(me);
  const changed = machine.trim() !== notebook.machine || steps !== notebook.grindSteps;

  async function saveMachine() {
    try { await actions.updateNotebook({ machine: machine.trim() || "De'Longhi", grindSteps: steps }); toast('Machine enregistrée.'); }
    catch (e) { toast(explain(e), 'error'); }
  }
  function exportData() {
    const blob = new Blob([JSON.stringify({ exporte: new Date().toISOString(), ...data }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cerise-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function signOut() {
    if (await confirm({ title: 'Se déconnecter ?', body: 'Vos cafés restent dans le carnet. Tu les retrouveras en te reconnectant.', confirmLabel: 'Me déconnecter' })) session.signOut();
  }

  return (
    <>
      <TopBar fallback="/" title="Réglages" />
      <section className="stack page-pad">
        {ctx.alone && <JoinCard me={me} onJoined={ctx.onJoined} />}
        <section className="card">
          <span className="cr-label">Sur ce téléphone</span>
          {mode === 'cloud' ? (
            <>
              <div className="row"><PersonDot person={me} /><span className="muted">{session.session.user.email}</span></div>
              <p className="muted">{members.includes(partner) ? `${NAMES[partner]} partage le carnet avec toi.` : `${NAMES[partner]} n’a pas encore rejoint le carnet.`}</p>
              {!members.includes(partner) && <Button {...linkProps('/inviter')} href="/inviter">Inviter {NAMES[partner]}</Button>}
              <p className="muted">Code du carnet : <strong className="mono">{notebook.code}</strong></p>
            </>
          ) : (
            <>
              <p className="muted">Ce carnet vit seulement sur ce téléphone. Qui l’utilise d’habitude ?</p>
              <Segmented label="Qui es-tu" value={me} onChange={setMe} options={[{ label: 'Valentin', value: 'valentin' }, { label: 'Manon', value: 'manon' }]} />
            </>
          )}
        </section>

        <section className="card">
          <span className="cr-label">Notation</span>
          <Segmented label="Notation" options={NOTATION_MODES} value={level} onChange={setLevel} />
          <p className="muted">{level === 'expert'
            ? 'Ton avis en cinq mots, puis les intensités et les cinq critères en détail. Le réglage de la machine reste ouvert.'
            : 'Ton avis en cinq mots, et trois questions faciles si tu veux en dire plus. Le mode Expert ajoute les intensités et les cinq critères.'}</p>
          <p className="muted">Ce choix vaut pour ce téléphone. Les tasses restent les mêmes dans les deux modes.</p>
        </section>

        <section className="card">
          <span className="cr-label">La machine</span>
          <label className="field">
            <span className="muted">Nom ou modèle</span>
            <input value={machine} onChange={(e) => setMachine(e.target.value)} placeholder="De'Longhi Magnifica Evo" />
          </label>
          <Stepper label="Crans de mouture" min={3} max={20} value={steps} onChange={setSteps} />
          <p className="muted">Nombre de crans de la molette de mouture : 13 sur Magnifica Evo et Dinamica.</p>
          {changed && <Button onClick={saveMachine}>Enregistrer la machine</Button>}
        </section>

        <InstallCard />

        <section className="card">
          <span className="cr-label">Vos données</span>
          <p className="muted">{data.coffees.length} cafés et {data.cups.length} tasses{mode === 'cloud' ? ', enregistrés dans la base partagée.' : ', sur ce téléphone seulement.'}</p>
          <Button variant="ghost" onClick={exportData} icon={<Icon name="download" />}>Télécharger une copie</Button>
        </section>

        {mode === 'cloud' && <Button variant="quiet" onClick={signOut}>Se déconnecter</Button>}
        <p className="muted center">Cerise · version {__APP_VERSION__}</p>
      </section>
    </>
  );
}
