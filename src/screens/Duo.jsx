import { CoffeeTile, Cup, DuoCups, PersonDot, Radar, useFirstTime } from '../components/ui.jsx';
import { NAMES, PEOPLE, hasCups, verdictOf, verdictWord } from '../model.js';

// Le verre de chacun se remplit à mesure des cafés notés, jusqu'au profil débloqué.
const PROGRESS_LOOK = ['low', 'low', 'meh', 'mid', 'good', 'high'];
import { UNLOCK, duoItems, explainProfile, idealIntensity } from '../taste.js';
import { openCoffee } from '../lib/nav.js';

export function Duo({ ctx }) {
  const { data, an, me } = ctx;
  const enter = useFirstTime('duo');
  const { profiles } = an;
  const ready = profiles.valentin.active && profiles.manon.active;
  const items = ready ? duoItems(profiles) : null;
  const both = data.coffees.filter((c) => verdictOf(data, c.id, 'valentin') !== undefined && verdictOf(data, c.id, 'manon') !== undefined);
  const ranked = [...(ready ? data.coffees.filter((c) => hasCups(data, c.id)) : both)]
    .sort((a, b) => (an.duo(b) ?? 0) - (an.duo(a) ?? 0) || (verdictOf(data, b.id, 'manon') ?? 0) + (verdictOf(data, b.id, 'valentin') ?? 0) - (verdictOf(data, a.id, 'manon') ?? 0) - (verdictOf(data, a.id, 'valentin') ?? 0));
  const ideal = PEOPLE.map((p) => ({ person: p, values: idealIntensity(data, p, an.weights) })).filter((s) => Object.values(s.values).some(Boolean));

  return (
    <section className="stack">
      <header>
        <span className="cr-label">Manon &amp; Valentin</span>
        <h1 className="display">Terrain commun</h1>
      </header>

      {ready ? (
        <>
          <DuoCups left={{ person: 'valentin', items: items.valentin }} right={{ person: 'manon', items: items.manon }}
            shared={items.shared.length ? items.shared : ['Encore à trouver']} />
          {PEOPLE.map((p) => (
            <div className="row top" key={p}>
              <PersonDot person={p} compact />
              <p>{explainProfile(profiles[p], p === me ? 'tu' : NAMES[p])}</p>
            </div>
          ))}
          {items.apart.length > 0 && (
            <section className="card">
              <h2 className="body-strong">Ce qui vous sépare</h2>
              {items.apart.map((x) => <p key={x.key}><strong>{x.label}</strong> : {NAMES[x.fan]} aime, {NAMES[x.fan === 'valentin' ? 'manon' : 'valentin']} évite.</p>)}
            </section>
          )}
        </>
      ) : (
        <section className="card">
          <p className="body-strong">Le terrain commun apparaît quand chacun a noté {UNLOCK} cafés différents.</p>
          <div className="progress-duo">
            {PEOPLE.map((p) => {
              const n = Math.min(UNLOCK, profiles[p].count);
              return (
                <div key={p} className="progress-person">
                  <Cup size={90} look={PROGRESS_LOOK[Math.min(n, UNLOCK)]} empty={!n} ring={(100 * n) / UNLOCK} label={`${NAMES[p]} : ${n} sur ${UNLOCK}`} />
                  <PersonDot person={p} />
                  <span className="muted">{n}/{UNLOCK} cafés</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {ideal.length > 0 && (
        <section className="card center-text">
          <h2 className="body-strong">Vos cafés préférés, en profil</h2>
          <Radar series={ideal} />
          <span className="muted">La moyenne des cafés que chacun a trouvés bons ou adorés.</span>
        </section>
      )}

      {ranked.length > 0 && (
        <section>
          <h2 className="cr-label">{ready ? 'Vos cafés, du plus partagé au moins partagé' : 'Les cafés que vous avez goûtés tous les deux'}</h2>
          {ranked.map((c) => (
            <div key={c.id} className="vt-item" data-cafe={c.id}><CoffeeTile variant="row" animate={enter} onClick={openCoffee(c.id)}
              note={PEOPLE.map((p) => `${NAMES[p]} : ${verdictWord(verdictOf(data, c.id, p))}`).join(' · ')}
              coffee={{ ...c, verdict: verdictOf(data, c.id, ctx.me) ?? verdictOf(data, c.id, ctx.me === 'manon' ? 'valentin' : 'manon'), match: an.duo(c) }} /></div>
          ))}
        </section>
      )}
    </section>
  );
}
