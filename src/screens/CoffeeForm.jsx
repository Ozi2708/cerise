import { useState } from 'react';
import { AromaFleck, Button, FAMILIES, Segmented, TopBar, useFeedback } from '../components/ui.jsx';
import { Stepper } from '../components/rating.jsx';
import { DIMS, DIM_LABELS, DIM_WORDS, PROCESSES, ROASTS, ROAST_FOR, machineAdvice, norm, normProcess } from '../model.js';
import { back, navigate, reset } from '../lib/nav.js';
import { explain } from '../lib/errors.js';

const TEXT = [
  ['name', 'Nom du café', 'Guji Hambela'],
  ['roaster', 'Torréfacteur', 'Atelier Pélican'],
  ['origin', 'Origine', 'Éthiopie'],
  ['region', 'Région', 'Guji'],
  ['producer', 'Producteur ou station', 'Station Hambela'],
  ['variety', 'Variété', 'Heirloom'],
  ['altitude', 'Altitude', '1 900–2 200 m'],
];
const BLANK = {
  name: '', roaster: '', origin: '', region: '', producer: '', variety: '', altitude: '', process: '', roast: '', roastFor: '',
  roasterNotes: [], flecks: [], intensity: null, flavored: false, roastedOn: '', price: null, weight: null, url: '',
};

/** Ce que Claude a lu, dans le format de l'app. */
export function fromFiche(f = {}, url = '') {
  const dims = f.intensity || {};
  const hasIntensity = DIMS.some((d) => dims[d]);
  return {
    values: {
      ...BLANK,
      name: f.name || '', roaster: f.roaster || '', origin: f.origin || '', region: f.region || '', producer: f.producer || '',
      variety: f.variety || '', altitude: f.altitude || '', process: normProcess(f.process) || '', roast: ROASTS.includes(f.roast) ? f.roast : '',
      roastFor: ROAST_FOR.includes(f.roast_for) ? f.roast_for : '', roasterNotes: f.roaster_notes || [],
      flecks: (f.flecks || []).filter((x) => x in FAMILIES), flavored: Boolean(f.flavored),
      intensity: hasIntensity ? Object.fromEntries(DIMS.map((d) => [d, dims[d] || 3])) : null,
      roastedOn: /^\d{4}-\d{2}-\d{2}$/.test(f.roasted_on || '') ? f.roasted_on : '', price: f.price ?? null, weight: f.weight_g ?? null, url,
    },
    uncertain: (f.uncertain || []).map((k) => ({ roast_for: 'roastFor', roaster_notes: 'roasterNotes', roasted_on: 'roastedOn', weight_g: 'weight' }[k] || k)),
  };
}

export function CoffeeForm({ ctx, coffee, prefill, onDone, wishlistDefault }) {
  const { actions, data, setActive } = ctx;
  const { toast, confirm } = useFeedback();
  const editing = Boolean(coffee);
  const [c, setC] = useState(() => (coffee ? { ...BLANK, ...coffee } : { ...BLANK, ...(prefill?.values || {}) }));
  const [notes, setNotes] = useState(() => (c.roasterNotes || []).join(', '));
  const [dest, setDest] = useState(wishlistDefault ? 'list' : 'machine');
  const [busy, setBusy] = useState(false);
  const uncertain = new Set(editing ? [] : prefill?.uncertain || []);
  const set = (key, value) => setC((x) => ({ ...x, [key]: value }));
  const doubt = (key) => (uncertain.has(key) ? ' uncertain' : '');
  const tips = machineAdvice(c);

  async function submit(e) {
    e.preventDefault();
    const name = c.name.trim();
    if (!name) return toast('Donne au moins un nom au café.', 'error');
    const values = {
      ...c, name, roasterNotes: notes.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean),
      price: c.price === '' || c.price === null || Number.isNaN(Number(c.price)) ? null : Number(c.price),
      weight: c.weight === '' || c.weight === null || Number.isNaN(Number(c.weight)) ? null : Math.round(Number(c.weight)),
    };
    delete values.id; delete values.createdAt; delete values.rebuy; delete values.favorite;
    if (!editing) {
      const twin = data.coffees.find((x) => norm(x.name) === norm(name) && norm(x.roaster) === norm(values.roaster));
      if (twin && await confirm({ title: 'Ce café est déjà sur l’étagère', body: `${twin.name}${twin.roaster ? ', ' + twin.roaster : ''}. Tu veux ouvrir sa fiche plutôt que d’en créer une deuxième ?`, confirmLabel: 'Ouvrir sa fiche', cancelLabel: 'Créer quand même' })) {
        onDone?.();
        return navigate('/cafe/' + twin.id, { replace: true });
      }
    }
    setBusy(true);
    try {
      if (editing) {
        await actions.updateCoffee(coffee.id, values);
        toast('Fiche enregistrée.');
        back('/cafe/' + coffee.id);
      } else {
        const saved = await actions.addCoffee({ ...values, wishlist: dest === 'list' });
        onDone?.();
        if (dest === 'list') { toast('Ajouté à votre liste.'); reset('/essayer'); }
        else { setActive(saved.id); toast('Café ajouté. À toi de verser.'); reset('/'); }
      }
    } catch (err) {
      toast(explain(err), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    const n = data.cups.filter((x) => x.coffeeId === coffee.id).length;
    if (!(await confirm({ title: `Supprimer ${coffee.name} ?`, body: n ? `Ses ${n} ${n > 1 ? 'tasses disparaissent' : 'tasse disparaît'} aussi, pour vous deux. Ça ne se rattrape pas.` : 'Il disparaît pour vous deux.', confirmLabel: 'Supprimer', danger: true }))) return;
    try {
      await actions.deleteCoffee(coffee.id);
      toast('Café supprimé.');
      reset('/etagere');
    } catch (err) {
      toast(explain(err), 'error');
    }
  }

  return (
    <>
      <TopBar fallback={editing ? '/cafe/' + coffee.id : '/'} title={editing ? 'Modifier la fiche' : 'Fiche du café'} />
      <form className="stack page-pad" onSubmit={submit} noValidate>
        {!editing && prefill && (
          <p className="card hint">{uncertain.size ? 'Claude a rempli la fiche. Vérifie les champs surlignés, il n’en était pas sûr.' : 'Claude a rempli la fiche. Vérifie-la, puis enregistre.'}</p>
        )}
        {TEXT.map(([key, label, example]) => (
          <label key={key} className={'field' + doubt(key)}>
            <span className="cr-label">{label}{uncertain.has(key) && <em> · à vérifier</em>}</span>
            <input value={c[key] || ''} onChange={(e) => set(key, e.target.value)} placeholder={example} required={key === 'name'} />
          </label>
        ))}

        <div className={'field' + doubt('process')}>
          <span className="cr-label">Process{uncertain.has('process') && <em> · à vérifier</em>}</span>
          <Segmented label="Process" options={[...PROCESSES, { label: 'Je ne sais pas', value: '' }]} value={normProcess(c.process) || ''} onChange={(v) => set('process', v)} />
        </div>
        <div className={'field' + doubt('roast')}>
          <span className="cr-label">Torréfaction{uncertain.has('roast') && <em> · à vérifier</em>}</span>
          <Segmented label="Torréfaction" options={[...ROASTS, { label: 'Je ne sais pas', value: '' }]} value={c.roast} onChange={(v) => set('roast', v)} />
          <Segmented label="Pensée pour" options={[{ label: 'Espresso', value: 'espresso' }, { label: 'Filtre', value: 'filtre' }, { label: 'Omni', value: 'omni' }, { label: '?', value: '' }]} value={c.roastFor} onChange={(v) => set('roastFor', v)} />
        </div>
        {tips.map((t) => <p key={t} className="card hint">{t}</p>)}

        <div className="grid2">
          <label className={'field' + doubt('roastedOn')}>
            <span className="cr-label">Torréfié le</span>
            <input type="date" value={c.roastedOn || ''} onChange={(e) => set('roastedOn', e.target.value)} />
          </label>
          <label className="field">
            <span className="cr-label">Prix (€)</span>
            <input inputMode="decimal" value={c.price ?? ''} onChange={(e) => set('price', e.target.value.replace(',', '.'))} placeholder="14" />
          </label>
          <label className="field">
            <span className="cr-label">Poids (g)</span>
            <input inputMode="numeric" value={c.weight ?? ''} onChange={(e) => set('weight', e.target.value)} placeholder="250" />
          </label>
        </div>

        <label className={'field' + doubt('roasterNotes')}>
          <span className="cr-label">Notes du torréfacteur</span>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Pêche, jasmin, bergamote" />
        </label>
        <fieldset className={'field' + doubt('flecks')}>
          <legend className="cr-label">Familles d’arômes</legend>
          <div className="wrap">
            {Object.keys(FAMILIES).map((f) => (
              <AromaFleck key={f} family={f} selected={c.flecks.includes(f)} onChange={(on) => set('flecks', on ? [...c.flecks, f] : c.flecks.filter((x) => x !== f))} />
            ))}
          </div>
        </fieldset>

        <fieldset className={'field' + doubt('intensity')}>
          <legend className="cr-label">Profil annoncé{uncertain.has('intensity') && <em> · estimation</em>}</legend>
          {c.intensity ? (
            <>
              <div className="steppers">
                {DIMS.map((d) => <Stepper key={d} label={DIM_LABELS[d]} min={1} max={5} value={c.intensity[d]} words={DIM_WORDS[d]} onChange={(v) => set('intensity', { ...c.intensity, [d]: v })} />)}
              </div>
              <Button variant="quiet" onClick={() => set('intensity', null)}>Je ne sais pas</Button>
            </>
          ) : (
            <Button variant="ghost" onClick={() => set('intensity', Object.fromEntries(DIMS.map((d) => [d, 3])))}>Indiquer acidité, douceur, corps…</Button>
          )}
        </fieldset>

        <label className="check">
          <input type="checkbox" checked={c.flavored} onChange={(e) => set('flavored', e.target.checked)} />
          Café aromatisé (vanille, noisette ajoutée…)
        </label>
        <label className="field">
          <span className="cr-label">Page du torréfacteur</span>
          <input type="url" inputMode="url" value={c.url || ''} onChange={(e) => set('url', e.target.value)} placeholder="https://" />
        </label>

        {!editing && (
          <Segmented label="Ce café" value={dest} onChange={setDest} options={[{ label: 'Il est dans la machine', value: 'machine' }, { label: 'À essayer plus tard', value: 'list' }]} />
        )}
        <Button type="submit" size="lg" block disabled={busy}>
          {busy ? 'Un instant…' : editing ? 'Enregistrer la fiche' : dest === 'list' ? 'Ajouter à la liste' : 'Enregistrer et verser ma tasse'}
        </Button>
        {editing && <Button variant="quiet" className="danger-text" onClick={remove}>Supprimer ce café</Button>}
      </form>
    </>
  );
}
