import { useState } from 'react';
import { CupDial, Knob, Segmented, HoldButton, Button, IconButton, Empty, WhoToggle, Icon, useFirstTime } from '../components/ui.jsx';
import { DRINKS, NAMES, STRENGTHS, TEMPS, bestCup, calendar, daysSince, nextDay, openedDays, other, sameSettings, settingsHint } from '../model.js';
import { UNLOCK } from '../taste.js';
import { linkProps, navigate } from '../lib/nav.js';
import { InstallCard } from './Profile.jsx';

export function Today({ ctx, coffee }) {
  const { data, draft, updateDraft, saveDraft, noter, setNoter, notebook, members, an, mode, activeDay, setActive } = ctx;
  const [celebrate, setCelebrate] = useState(false);
  const [pourKey, setPourKey] = useState(0);
  // La verse joue à l'arrivée d'un sachet, pas à chaque retour sur l'accueil. « Rejouer la verse » la relance.
  const pour = useFirstTime('verse:' + (coffee?.id || '') + ':' + (activeDay || ''));
  const [hint, setHint] = useState(null);

  if (!coffee) {
    return (
      <Empty title="Ton étagère est vide" actions={<>
        <Button size="lg" block {...linkProps('/photo')} href="/photo" icon={<Icon name="camera" />}>Photographier le paquet</Button>
        <Button size="lg" block variant="ghost" {...linkProps('/fiche')} href="/fiche">Saisir à la main</Button>
      </>}>
        Ajoute le café qui est dans la machine pour noter ta première tasse.
      </Empty>
    );
  }

  const set = (key) => (value) => updateDraft({ settings: { ...draft.settings, [key]: value } });
  const age = daysSince(coffee.roastedOn);
  const date = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' }).format(new Date());
  const best = bestCup(data, coffee.id);
  const partner = other(ctx.me);
  const p = an.profiles[noter];
  const left = UNLOCK - p.count;

  // Calendrier de l'Avent : sachet en cours, sachet suivant, café déjà goûté dans une autre case.
  const cal = calendar(data);
  const opened = openedDays(data);
  const lastOpened = Math.max(0, ...opened);
  const next = activeDay ? nextDay(data, activeDay) : null;
  const resume = !activeDay && cal.length && lastOpened < cal.at(-1).day ? cal.find((x) => x.day === lastOpened) || cal.find((x) => x.day > lastOpened) : null;
  const earlier = activeDay ? (coffee.days || []).filter((d) => d < activeDay && opened.has(d)) : [];

  async function save() {
    const saved = await saveDraft();
    if (!saved) return;
    setCelebrate(true);
    setTimeout(() => setCelebrate(false), 1500);
    setHint(settingsHint(data, coffee.id, saved.verdict, saved.settings, saved.id));
  }

  return (
    <section className="stack">
      <header className="row between">
        <span className="cr-label">{date} · tasse du jour</span>
        <div className="row tight">
          <WhoToggle value={noter} onChange={setNoter} />
          <IconButton icon="sliders" label="Réglages" href="/profil" />
        </div>
      </header>

      {mode === 'cloud' && !members.includes(partner) && (
        <a className="card banner" {...linkProps('/inviter')}>
          <span><strong>{NAMES[partner]} n’a pas encore rejoint le carnet.</strong> Envoie-lui le code {notebook.code}.</span>
        </a>
      )}

      {activeDay ? (
        <div className="card calendar-bar">
          <span><strong>Jour {activeDay}</strong> <span className="muted inline">sur {cal.at(-1).day}{opened.has(activeDay) ? '' : ' · sachet à ouvrir'}</span></span>
          {next && opened.has(activeDay) && (
            <Button variant="quiet" onClick={() => setActive(next.coffee.id, next.day)}>Ouvrir le jour {next.day}</Button>
          )}
        </div>
      ) : resume ? (
        <div className="card calendar-bar">
          <span className="muted inline">Calendrier en pause</span>
          <Button variant="quiet" onClick={() => setActive(resume.coffee.id, resume.day)}>Reprendre au jour {resume.day}</Button>
        </div>
      ) : null}

      <div>
        <h1 className="display"><a {...linkProps('/cafe/' + coffee.id)}>{coffee.name}</a></h1>
        <span className="muted">{[coffee.roaster, (coffee.roasterNotes || []).slice(0, 2).join(', ') || coffee.process, age !== undefined && 'J+' + age].filter(Boolean).join(' · ')}</span>
        {earlier.length > 0 && (
          <span className="muted">Déjà goûté au jour {earlier.join(' et ')} : la tasse repart du meilleur réglage.</span>
        )}
      </div>

      <div className="dial">
        <CupDial value={draft.verdict} onChange={(verdict) => { updateDraft({ verdict }); setHint(null); }}
          flecks={draft.flecks || coffee.flecks} pour={pour || pourKey > 0} pourKey={pourKey} celebrate={celebrate} size={340} label={'Verdict de ' + NAMES[noter]} />
      </div>
      <div className="row center">
        <span className="muted">Glisse le doigt de haut en bas pour noter</span>
        <Button variant="quiet" onClick={() => setPourKey((k) => k + 1)}>Rejouer la verse</Button>
      </div>

      <Segmented label="Boisson" options={DRINKS} value={draft.drink} onChange={(drink) => updateDraft({ drink })} />

      <div className="row between">
        <span className="cr-label">Réglage de la {notebook.machine}</span>
        {best && sameSettings(best.settings, draft.settings) && <span className="chip">Réglage idéal</span>}
      </div>
      <div className="knobs">
        <Knob label="Mouture" min={1} max={notebook.grindSteps} value={Math.min(draft.settings.grind, notebook.grindSteps)} onChange={set('grind')} showMax />
        <Knob label="Arôme" min={1} max={5} value={draft.settings.strength} onChange={set('strength')} words={STRENGTHS} />
        <Knob label="Quantité" min={15} max={240} step={5} value={draft.settings.volume} onChange={set('volume')} unit="ml" />
      </div>
      <div className="row center">
        <Segmented label="Température" options={TEMPS} value={draft.settings.temp} onChange={set('temp')} />
      </div>

      <label className="field">
        <span className="cr-label">Un mot sur cette tasse</span>
        <textarea rows="2" value={draft.note} onChange={(e) => updateDraft({ note: e.target.value })} placeholder="Plus rond qu’hier, très bon en refroidissant." />
      </label>

      <HoldButton doneLabel="Tasse notée" onComplete={save}>Maintenir pour enregistrer</HoldButton>
      <Button variant="ghost" block onClick={() => navigate('/noter')}>Noter en détail : arômes, acidité, corps…</Button>

      {hint && <p className="card hint" role="status">{hint}</p>}
      <p className="muted center">
        {p.active
          ? <>Le profil de {NAMES[noter]} est prêt. <a className="link" {...linkProps('/duo')}>Voir le terrain commun</a></>
          : `Encore ${left} ${left > 1 ? 'cafés' : 'café'} à noter pour débloquer le profil de ${NAMES[noter]}.`}
      </p>
      <p className="center"><a className="link" {...linkProps('/etagere')}>Changer de café</a></p>
      <InstallCard compact />
    </section>
  );
}
