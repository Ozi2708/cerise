import { CupDial, Knob, Segmented, HoldButton, AromaFleck, TopBar, WhoToggle, Button, FAMILIES, useFeedback } from '../components/ui.jsx';
import { DIMS, DIM_LABELS, DIM_WORDS, DRINKS, JAR, MILKS, MILK_DRINKS, NAMES, STRENGTHS, TEMPS, VERDICT_WORDS, coffeeIntensity } from '../model.js';
import { back } from '../lib/nav.js';

/** Noter en détail : boisson, réglage, ce que tu sens, ton avis critère par critère, arômes. */
export function Detail({ ctx, coffee, draft, updateDraft, onSaved, onDelete }) {
  const { data, notebook, setNoter } = ctx;
  const { confirm } = useFeedback();
  const known = coffeeIntensity(data, coffee);
  const intensity = draft.intensity || Object.fromEntries(DIMS.map((d) => [d, Math.round(known[d] || 3)]));
  const flecks = draft.flecks || coffee.flecks || [];
  const set = (key) => (value) => updateDraft({ settings: { ...draft.settings, [key]: value } });
  const editing = Boolean(draft.cupId);

  async function save() {
    // Les intensités affichées comptent comme confirmées : elles viennent du paquet ou de la dernière dégustation.
    const saved = await ctx.saveDraft({ ...draft, intensity, flecks });
    if (saved) { onSaved?.(saved); back('/'); }
  }
  async function remove() {
    if (await confirm({ title: 'Supprimer cette tasse ?', body: 'Elle disparaît pour vous deux. Ça ne se rattrape pas.', confirmLabel: 'Supprimer', danger: true })) {
      if (await onDelete(draft.cupId)) back('/');
    }
  }

  return (
    <>
      <TopBar fallback={'/cafe/' + coffee.id}>
        {editing ? null : <WhoToggle value={draft.person} onChange={(p) => setNoter(p)} />}
      </TopBar>
      <section className="stack page-pad">
        <div className="center-text">
          <span className="cr-label">{editing ? `Corriger la tasse de ${NAMES[draft.person]}` : `Tasse de ${NAMES[draft.person]}`}{draft.day ? ` · jour ${draft.day}` : ''}</span>
          <h1 className="title">{coffee.name}</h1>
        </div>
        <div className="dial">
          <CupDial value={draft.verdict} onChange={(verdict) => updateDraft({ verdict })} flecks={flecks} pour={false} size={260} label={'Verdict de ' + NAMES[draft.person]} />
        </div>
        <p className="muted center">{draft.verdict} · {VERDICT_WORDS[draft.verdict - 1]}</p>

        <section className="stack tight" aria-label="Ta boisson">
          <h2 className="cr-label">Ta boisson</h2>
          <Segmented label="Boisson" options={DRINKS} value={draft.drink} onChange={(drink) => updateDraft({ drink })} />
          {MILK_DRINKS.includes(draft.drink) && (
            <div className="row">
              <span className="muted">Lait</span>
              <Segmented label="Lait" options={MILKS} value={draft.milk} onChange={(milk) => updateDraft({ milk })} />
            </div>
          )}
        </section>

        <section className="stack tight" aria-label="Réglage de la machine">
          <h2 className="cr-label">Réglage de la {notebook.machine}</h2>
          <div className="knobs">
            <Knob label="Mouture" min={1} max={notebook.grindSteps} value={Math.min(draft.settings.grind, notebook.grindSteps)} onChange={set('grind')} showMax />
            <Knob label="Arôme" min={1} max={5} value={draft.settings.strength} onChange={set('strength')} words={STRENGTHS} />
            <Knob label="Quantité" min={15} max={240} step={5} value={draft.settings.volume} onChange={set('volume')} unit="ml" />
          </div>
          <Segmented label="Température" options={TEMPS} value={draft.settings.temp} onChange={set('temp')} />
          <span className="muted">Mouture : un cran à la fois, moulin en marche. L’effet arrive après 2 ou 3 cafés.</span>
        </section>

        <section className="stack tight" aria-label="Ce que tu sens">
          <h2 className="cr-label">Ce que tu sens</h2>
          <span className="muted">{coffee.intensity || data.cups.some((c) => c.coffeeId === coffee.id && c.intensity) ? 'Pré-rempli. Ajuste ce que tu goûtes vraiment.' : 'Glisse chaque molette vers le haut ou le bas.'}</span>
          <div className="knobs">
            {DIMS.map((d) => (
              <Knob key={d} label={DIM_LABELS[d]} size={64} min={1} max={5} value={intensity[d]} words={DIM_WORDS[d]}
                onChange={(v) => updateDraft({ intensity: { ...intensity, [d]: v } })} />
            ))}
          </div>
        </section>

        <section className="stack tight" aria-label="Et pour toi">
          <h2 className="cr-label">Et pour toi ?</h2>
          <span className="muted">Critère par critère : pas assez, juste bien ou trop. C’est ce qui explique ta note.</span>
          {DIMS.map((d) => (
            <div key={d} className="jar-row">
              <strong>{DIM_LABELS[d]}</strong>
              <Segmented label={DIM_LABELS[d] + ' : ton avis'} options={JAR} value={draft.jar?.[d] ?? ''}
                onChange={(v) => updateDraft({ jar: { ...(draft.jar || {}), [d]: v } })} />
            </div>
          ))}
        </section>

        <section className="stack tight" aria-label="Arômes">
          <h2 className="cr-label">Arômes</h2>
          <span className="muted">Chaque arôme coché dépose son éclat dans ta tasse.</span>
          <div className="wrap">
            {Object.keys(FAMILIES).map((f) => (
              <AromaFleck key={f} family={f} selected={flecks.includes(f)}
                onChange={(on) => updateDraft({ flecks: on ? [...flecks, f] : flecks.filter((x) => x !== f) })} />
            ))}
          </div>
        </section>

        <label className="field">
          <span className="cr-label">Un mot sur cette tasse</span>
          <textarea rows="3" value={draft.note} onChange={(e) => updateDraft({ note: e.target.value })} placeholder="Plus rond qu’hier, très bon en refroidissant." />
        </label>
        {editing && <Button variant="quiet" className="danger-text" onClick={remove}>Supprimer cette tasse</Button>}
      </section>
      <div className="bottom-bar">
        <HoldButton doneLabel={editing ? 'Tasse corrigée' : 'Tasse notée'} onComplete={save}>
          {editing ? 'Maintenir pour corriger' : 'Maintenir pour enregistrer'}
        </HoldButton>
      </div>
    </>
  );
}
