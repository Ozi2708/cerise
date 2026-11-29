import { CupDial, Segmented, HoldButton, AromaFleck, TopBar, WhoToggle, Button, FAMILIES, useFeedback } from '../components/ui.jsx';
import { MachineSettings, Stepper, VerdictPicker } from '../components/rating.jsx';
import { DIMS, DIM_LABELS, DIM_WORDS, DRINKS, JAR, MILKS, MILK_DRINKS, NAMES, SIMPLE_DIMS, SIMPLE_WORDS, bestCup, coffeeIntensity, sameSettings } from '../model.js';
import { back } from '../lib/nav.js';

/**
 * Noter en détail. Simple : l'avis en cinq mots, puis amer, acide, corsé et les arômes si l'on veut.
 * Expert : la note sur 9, ce que tu sens critère par critère (intensités), ton avis sur chaque critère, les arômes.
 */
export function Detail({ ctx, coffee, draft, updateDraft, onSaved, onDelete }) {
  const { data, notebook, setNoter, level } = ctx;
  const expert = level === 'expert';
  const best = bestCup(data, coffee.id);
  const { confirm } = useFeedback();
  const known = coffeeIntensity(data, coffee);
  const intensity = draft.intensity || Object.fromEntries(DIMS.map((d) => [d, Math.round(known[d] || 3)]));
  const flecks = draft.flecks || coffee.flecks || [];
  const editing = Boolean(draft.cupId);

  async function save() {
    // Expert : les intensités affichées comptent comme confirmées (elles viennent du paquet ou de la dernière dégustation).
    // Simple : on ne les a pas montrées, on n'enregistre que ce qui a été dit.
    const saved = await ctx.saveDraft({ ...draft, intensity: expert ? intensity : draft.intensity, flecks });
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
          <CupDial readOnly words={expert ? undefined : SIMPLE_WORDS} value={draft.verdict} flecks={flecks} pour={false} size={220} label={'Verdict de ' + NAMES[draft.person]} />
        </div>
        <VerdictPicker level={level} value={draft.verdict} label={'Avis de ' + NAMES[draft.person]} onChange={(verdict) => updateDraft({ verdict })} />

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

        <MachineSettings key={level} notebook={notebook} settings={draft.settings} defaultOpen={expert}
          ideal={best && sameSettings(best.settings, draft.settings)} onChange={(settings) => updateDraft({ settings })} />

        {expert && (
          <section className="stack tight" aria-label="Ce que tu sens">
            <h2 className="cr-label">Ce que tu sens</h2>
            <span className="muted">{coffee.intensity || data.cups.some((c) => c.coffeeId === coffee.id && c.intensity) ? 'Pré-rempli. Ajuste ce que tu goûtes vraiment.' : 'Règle chaque critère avec − et +.'}</span>
            <div className="steppers">
              {DIMS.map((d) => (
                <Stepper key={d} label={DIM_LABELS[d]} min={1} max={5} value={intensity[d]} words={DIM_WORDS[d]}
                  onChange={(v) => updateDraft({ intensity: { ...intensity, [d]: v } })} />
              ))}
            </div>
          </section>
        )}

        <section className="stack tight" aria-label={expert ? 'Et pour toi' : 'Si tu veux en dire plus'}>
          <h2 className="cr-label">{expert ? 'Et pour toi ?' : 'Si tu veux en dire plus'}</h2>
          <span className="muted">{expert
            ? 'Critère par critère : pas assez, juste bien ou trop. C’est ce qui explique ta note.'
            : 'Pour chaque point : pas assez, juste bien ou trop. Ça aide Cerise à comprendre ton avis.'}</span>
          {(expert ? DIMS.map((d) => [d, DIM_LABELS[d]]) : SIMPLE_DIMS).map(([d, name]) => (
            <div key={d} className="jar-row">
              <strong>{name}</strong>
              <Segmented label={name + ' : ton avis'} options={JAR} value={draft.jar?.[d] ?? ''}
                onChange={(v) => updateDraft({ jar: { ...(draft.jar || {}), [d]: v } })} />
            </div>
          ))}
        </section>

        <section className="stack tight" aria-label="Arômes">
          <h2 className="cr-label">{expert ? 'Arômes' : 'Arômes, si tu en reconnais'}</h2>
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
