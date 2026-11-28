import { useState } from 'react';
import { CoffeeTile, Segmented, Button, Empty, Icon } from '../components/ui.jsx';
import { hasCups, plural, shelf, verdictOf } from '../model.js';
import { linkProps, navigate } from '../lib/nav.js';

const FILTERS = [
  { label: 'Tous', value: 'all' }, { label: 'À racheter', value: 'rebuy' }, { label: 'Favoris', value: 'favorite' },
  { label: 'Valentin', value: 'valentin' }, { label: 'Manon', value: 'manon' },
];

export const tileCoffee = (data, an, c) => {
  const v = verdictOf(data, c.id, 'valentin'), m = verdictOf(data, c.id, 'manon');
  return { ...c, toTaste: !hasCups(data, c.id), verdict: v ?? m, verdicts: { valentin: v, manon: m }, match: an.duo(c) };
};

export function Shelf({ ctx }) {
  const { data, an } = ctx;
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const list = shelf(data, { filter, query, matchOf: an.duo });
  const tasted = data.coffees.filter((c) => hasCups(data, c.id));
  const since = data.cups.length ? new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(new Date([...data.cups].sort((a, b) => a.at.localeCompare(b.at))[0].at)) : null;
  const sortedByMatch = list.some((c) => an.duo(c) !== undefined) && !['valentin', 'manon'].includes(filter);

  if (!data.coffees.length) {
    return (
      <Empty title="Rien sur l’étagère" actions={<Button size="lg" block href="/photo" {...linkProps('/photo')} icon={<Icon name="camera" />}>Photographier un paquet</Button>}>
        Chaque café que vous goûtez vient se ranger ici, avec vos verdicts.
      </Empty>
    );
  }
  return (
    <section className="stack">
      <header>
        <span className="cr-label">Manon &amp; Valentin</span>
        <h1 className="display">L’étagère</h1>
        <span className="muted">
          {plural(tasted.length, 'café goûté', 'cafés goûtés')}{since ? ` depuis ${since}` : ''} · {data.coffees.filter((c) => c.rebuy).length} à racheter
        </span>
      </header>
      <div className="search">
        <Icon name="search" size={20} />
        <input type="search" aria-label="Chercher un café" placeholder="Un café, une origine, une note…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <Segmented label="Filtres" options={FILTERS} value={filter} onChange={setFilter} />
      {sortedByMatch && <span className="muted">Trié par match duo</span>}
      {!list.length && <p className="muted center">Aucun café ne correspond.</p>}
      <div className="grid">
        {list.map((c, i) => (
          <CoffeeTile key={c.id} delay={Math.min(i, 8) * 60} onClick={() => navigate('/cafe/' + c.id)} coffee={tileCoffee(data, an, c)} />
        ))}
      </div>
    </section>
  );
}
