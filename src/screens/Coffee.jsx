import { Cup, Knob, Button, PersonDot, AromaFleck, TopBar, IconButton, useFeedback, FAMILIES } from '../components/ui.jsx';
import {
  DIMS, DIM_LABELS, DIM_WORDS, JAR_WORDS, MILK_DRINKS, NAMES, PEOPLE, STRENGTHS, aromaCounts, bestCup, coffeeIntensity, cupsOf,
  dayFor, daysLabel, daysSince, jarOf, joinFr, verdictOf, verdictWord,
} from '../model.js';
import { UNLOCK, band } from '../taste.js';
import { navigate, reset } from '../lib/nav.js';
import { explain } from '../lib/errors.js';

const when = (iso) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' }).format(new Date(iso));
const euros = (n) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 2 });

export function Coffee({ ctx, coffee }) {
  const { data, an, actions, setActive, editCup, notebook } = ctx;
  const { toast } = useFeedback();
  const cups = cupsOf(data, coffee.id);
  const marks = PEOPLE.map((p) => ({ person: p, value: verdictOf(data, coffee.id, p) })).filter((m) => m.value !== undefined);
  const best = bestCup(data, coffee.id);
  const age = daysSince(coffee.roastedOn);
  const duo = an.duo(coffee);
  const single = PEOPLE.map((p) => ({ p, m: an.match(coffee, p) })).filter((x) => x.m !== undefined);
  const reason = an.reason(coffee);
  const intensity = coffeeIntensity(data, coffee);
  const hasIntensity = DIMS.some((d) => intensity[d]);
  const aromas = aromaCounts(data, coffee);

  async function toggle(key, label) {
    try { await actions.updateCoffee(coffee.id, { [key]: !coffee[key] }); toast(!coffee[key] ? label : 'C’est noté.'); }
    catch (e) { toast(explain(e), 'error'); }
  }

  // Ce que chacun voudrait changer, d'après « pas assez / trop ».
  const advice = PEOPLE.map((p) => {
    const wants = DIMS.map((d) => [d, jarOf(data, coffee.id, p, d)]).filter(([, v]) => v === 'high' || v === 'low');
    if (!wants.length) return null;
    const words = wants.map(([d, v]) => `${v === 'high' ? 'moins' : 'plus'} ${d === 'acid' ? 'd’acidité' : d === 'sweet' ? 'de douceur' : d === 'bitter' ? 'd’amertume' : d === 'body' ? 'de corps' : 'de longueur'}`);
    return `Pour ${NAMES[p]}, il serait parfait avec ${joinFr(words)}.`;
  }).filter(Boolean);
  const milkFan = PEOPLE.map((p) => ({ p, b: bestCup(data, coffee.id, p) })).find((x) => x.b && MILK_DRINKS.includes(x.b.drink) && x.b.verdict >= 7 && best && x.b.id !== best.id);

  const facts = [
    ['Origine', [coffee.origin, coffee.region].filter(Boolean).join(', ')], ['Producteur', coffee.producer], ['Variété', coffee.variety],
    ['Process', coffee.process], ['Altitude', coffee.altitude], ['Torréfaction', [coffee.roast, coffee.roastFor && 'pour ' + coffee.roastFor].filter(Boolean).join(', ')],
    ['Torréfié le', coffee.roastedOn && new Date(coffee.roastedOn).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })],
    ['Prix', coffee.price ? euros(coffee.price) + (coffee.weight ? ` les ${coffee.weight} g · ${euros((coffee.price * 1000) / coffee.weight)} le kilo` : '') : ''],
    ['Notes du torréfacteur', (coffee.roasterNotes || []).join(', ')],
    ['Calendrier', coffee.collection],
  ].filter(([, v]) => v);

  return (
    <>
      <TopBar fallback="/etagere">
        <IconButton icon="pencil" label="Modifier la fiche" href={'/fiche/' + coffee.id} />
        <IconButton icon="heart" label={coffee.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'} pressed={coffee.favorite} tone="crema" onClick={() => toggle('favorite', 'Ajouté aux favoris.')} />
      </TopBar>
      <section className="stack page-pad">
        <div className="hero">
          <span className="cr-label">{[daysLabel(coffee.days), coffee.roaster].filter(Boolean).join(' · ')}</span>
          <h1 className="display">{coffee.name}</h1>
          <span className="muted">{[coffee.origin, coffee.region, coffee.process, coffee.variety, coffee.altitude, age !== undefined && 'J+' + age].filter(Boolean).join(' · ')}</span>
          <Cup className="hero-glass" size={230} verdict={marks[0]?.value} empty={!cups.length} steam={cups.length > 0} flecks={aromas.map(([f]) => f)} marks={marks}
            label={cups.length ? `Tasse du ${coffee.name} : ` + marks.map((m) => `${NAMES[m.person]} : ${verdictWord(m.value)}`).join(', ') : 'Café à goûter'} />
          <div className="row center">
            {marks.find((m) => m.person === 'valentin') && <PersonDot person="valentin" score={verdictOf(data, coffee.id, 'valentin')} />}
            {duo !== undefined && (
              <span className="match-big">
                <strong>{duo} %</strong>
                <span className="cr-label">Match duo</span>
              </span>
            )}
            {marks.find((m) => m.person === 'manon') && <PersonDot person="manon" score={verdictOf(data, coffee.id, 'manon')} />}
            {!marks.length && <span className="muted">À goûter</span>}
          </div>
        </div>

        {reason ? (
          <section className="card">
            <h2 className="body-strong crema">{duo !== undefined ? `Pourquoi ${duo} %` : single.map((x) => `${NAMES[x.p]} : ${x.m} %`).join(' · ')}</h2>
            <p>{reason}</p>
            {duo !== undefined && <span className="muted">{band(duo)} pour vous deux : c’est le plus bas de vos deux matchs.</span>}
          </section>
        ) : (
          <p className="muted">Le match arrive quand chacun a noté {UNLOCK} cafés ({PEOPLE.map((p) => `${NAMES[p]} ${Math.min(an.profiles[p].count, UNLOCK)}/${UNLOCK}`).join(', ')}).</p>
        )}

        {hasIntensity && (
          <section className="card">
            <div className="row between"><h2 className="body-strong">Dans le détail</h2><span className="muted">intensité · avis de chacun</span></div>
            {DIMS.map((d) => {
              const lvl = intensity[d] ? Math.round(intensity[d]) : 0;
              return (
                <div className="detail-row" key={d}>
                  <strong>{DIM_LABELS[d]}</strong>
                  <span className="bars" role="img" aria-label={lvl ? `${DIM_LABELS[d]} ${lvl} sur 5, ${DIM_WORDS[d][lvl - 1]}` : `${DIM_LABELS[d]} inconnue`}>
                    {[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= lvl ? 'on' : ''} />)}
                  </span>
                  {PEOPLE.map((p) => {
                    const v = jarOf(data, coffee.id, p, d);
                    return <span key={p} className={'jar ' + (v && v !== 'ok' ? 'off' : '')}><b className={'ini ' + p}>{NAMES[p][0]}</b>{v ? JAR_WORDS[v] : '–'}</span>;
                  })}
                </div>
              );
            })}
            {advice.map((a) => <span key={a} className="muted">{a}</span>)}
          </section>
        )}

        {best && (
          <section className="card" aria-label="Réglage idéal">
            <div className="row between"><h2 className="body-strong">Réglage idéal</h2><span className="muted">{NAMES[best.person]} : {verdictWord(best.verdict)}</span></div>
            <div className="knobs">
              <Knob label="Mouture" size={60} min={1} max={notebook.grindSteps} value={best.settings.grind} showMax readOnly />
              <Knob label="Arôme" size={60} min={1} max={5} value={best.settings.strength} words={STRENGTHS} readOnly />
              <Knob label="Quantité" size={60} min={15} max={240} step={5} value={best.settings.volume} unit="ml" readOnly />
            </div>
            <span className="muted">{best.drink}, température {best.settings.temp}.{milkFan ? ` ${NAMES[milkFan.p]} le préfère en ${milkFan.b.drink.toLowerCase()}.` : ''}</span>
          </section>
        )}

        {aromas.length > 0 && (
          <section className="stack tight">
            <h2 className="cr-label">Arômes relevés</h2>
            <div className="wrap">{aromas.map(([f, n]) => <AromaFleck key={f} family={f} static>{FAMILIES[f]}{n ? ` · ${n}` : ''}</AromaFleck>)}</div>
          </section>
        )}

        {facts.length > 0 && (
          <dl className="facts">
            {facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            {coffee.url && <div><dt>Page</dt><dd><a className="link" href={coffee.url} target="_blank" rel="noreferrer">Voir chez le torréfacteur</a></dd></div>}
          </dl>
        )}

        {cups.length > 0 && (
          <section aria-label="Les tasses">
            <h2 className="cr-label">Les tasses</h2>
            {cups.map((c) => (
              <button type="button" className="cup-row" key={c.id} onClick={() => editCup(c)} aria-label={`Corriger la tasse de ${NAMES[c.person]} du ${when(c.at)}`}>
                <PersonDot person={c.person} compact score={c.verdict} />
                <span>
                  <strong>{when(c.at)}{c.day ? ` · jour ${c.day}` : ''} · {c.drink}, mouture {c.settings.grind}</strong>
                  {c.note && <span className="muted">{c.note}</span>}
                </span>
              </button>
            ))}
            <span className="muted">Touche une tasse pour la corriger ou la supprimer.</span>
          </section>
        )}
      </section>
      <div className="bottom-bar row">
        <Button size="lg" block onClick={() => { setActive(coffee.id, dayFor(data, coffee)); reset('/'); }}>Verser une tasse</Button>
        <Button size="lg" variant="ghost" aria-pressed={coffee.rebuy} onClick={() => toggle('rebuy', 'Ajouté à « À racheter ».')}>{coffee.rebuy ? 'À racheter ✓' : 'Racheter'}</Button>
      </div>
    </>
  );
}

export function NotFound() {
  return (
    <section className="empty">
      <h1 className="title">Ce café n’est plus sur l’étagère</h1>
      <p className="muted">Il a peut-être été supprimé sur l’autre téléphone.</p>
      <Button onClick={() => navigate('/etagere', { replace: true })}>Retour à l’étagère</Button>
    </section>
  );
}
