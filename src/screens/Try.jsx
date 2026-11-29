import { Button, CoffeeTile, Icon, useFirstTime } from '../components/ui.jsx';
import { NAMES, PEOPLE, hasCups, other, verdictOf, verdictWord } from '../model.js';
import { linkProps, openCoffee } from '../lib/nav.js';

/** À essayer : ce que l'un a goûté et pas l'autre, et votre liste de cafés à acheter. */
export function Try({ ctx }) {
  const { data, an } = ctx;
  const enter = useFirstTime('essayer');
  const forPerson = (p) => data.coffees
    .filter((c) => verdictOf(data, c.id, p) === undefined && verdictOf(data, c.id, other(p)) !== undefined)
    .map((c) => ({ c, m: an.match(c, p), v: verdictOf(data, c.id, other(p)) }))
    .sort((a, b) => (b.m ?? b.v * 10) - (a.m ?? a.v * 10));
  const list = data.coffees.filter((c) => c.wishlist && !hasCups(data, c.id)).sort((a, b) => (an.duo(b) ?? -1) - (an.duo(a) ?? -1));

  return (
    <section className="stack">
      <header>
        <span className="cr-label">Manon &amp; Valentin</span>
        <h1 className="display">À essayer</h1>
      </header>

      {PEOPLE.map((p) => {
        const rows = forPerson(p);
        if (!rows.length) return null;
        return (
          <section key={p}>
            <h2 className="cr-label">À faire goûter à {NAMES[p]}</h2>
            {rows.map(({ c, m, v }) => (
              <div key={c.id} className="vt-item" data-cafe={c.id}><CoffeeTile variant="row" animate={enter} onClick={openCoffee(c.id)}
                note={`Avis de ${NAMES[other(p)]} : ${verdictWord(v)}${m !== undefined ? ` · match ${NAMES[p]} ${m} %` : ''}`}
                coffee={{ ...c, verdict: v }} /></div>
            ))}
          </section>
        );
      })}

      <section>
        <h2 className="cr-label">Notre liste</h2>
        {list.length ? list.map((c) => (
          <div key={c.id} className="vt-item" data-cafe={c.id}><CoffeeTile variant="row" animate={enter} onClick={openCoffee(c.id)}
            note={[c.roaster, c.origin, c.process].filter(Boolean).join(' · ') || 'À goûter ensemble'}
            coffee={{ ...c, toTaste: true, match: an.duo(c) }} /></div>
        )) : <p className="muted">Un café repéré chez un torréfacteur ou un ami ? Ajoute-le ici, Cerise estimera votre match avant que vous l’achetiez.</p>}
      </section>
      <Button size="lg" block variant="ghost" href="/photo?liste=1" {...linkProps('/photo?liste=1')} icon={<Icon name="plus" />}>Ajouter un café à essayer</Button>
    </section>
  );
}
