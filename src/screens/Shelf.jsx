import { useState } from 'react';
import { CoffeeTile, Segmented, Button, Empty, Icon, useFirstTime } from '../components/ui.jsx';
import { daysLabel, hasCups, openedDays, plural, shelf, verdictOf } from '../model.js';
import { linkProps, navigate, openCoffee } from '../lib/nav.js';
import { JoinCard } from './Pair.jsx';

const FILTERS = [
  { label: 'Tous', value: 'all' }, { label: 'À racheter', value: 'rebuy' }, { label: 'Favoris', value: 'favorite' },
  { label: 'Valentin', value: 'valentin' }, { label: 'Manon', value: 'manon' },
];

export const tileCoffee = (data, an, c, me = 'valentin') => {
  const v = verdictOf(data, c.id, 'valentin'), m = verdictOf(data, c.id, 'manon');
  const mine = me === 'manon' ? m : v, theirs = me === 'manon' ? v : m;
  return { ...c, roaster: c.days?.length ? daysLabel(c.days) : c.roaster, toTaste: !hasCups(data, c.id), verdict: mine ?? theirs, verdicts: { valentin: v, manon: m }, match: an.duo(c) };
};

export function Shelf({ ctx }) {
  const { data, an } = ctx;
  const hasCalendar = data.coffees.some((c) => c.days?.length);
  const [filter, setFilter] = useState(hasCalendar ? 'calendar' : 'all');
  const filters = hasCalendar ? [{ label: 'Calendrier', value: 'calendar' }, ...FILTERS] : FILTERS;
  const cases = data.coffees.reduce((n, c) => n + (c.days?.length || 0), 0);
  const [query, setQuery] = useState('');
  // La cascade joue à la première visite et à chaque changement de filtre, pas au retour d'une fiche.
  const first = useFirstTime('etagere');
  const [picked, setPicked] = useState(false);
  const cascade = first || picked;
  const pick = (f) => { setPicked(true); setFilter(f); };
  const list = shelf(data, { filter, query, matchOf: an.duo });
  const tasted = data.coffees.filter((c) => hasCups(data, c.id));
  const since = data.cups.length ? new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(new Date([...data.cups].sort((a, b) => a.at.localeCompare(b.at))[0].at)) : null;
  const sortedByMatch = list.some((c) => an.duo(c) !== undefined) && !['valentin', 'manon', 'calendar'].includes(filter);

  if (!data.coffees.length) {
    return (
      <>
        {ctx.alone && <div className="page-pad"><JoinCard me={ctx.me} onJoined={ctx.onJoined} /></div>}
        <Empty title="Rien sur l’étagère" actions={<Button size="lg" block href="/photo" {...linkProps('/photo')} icon={<Icon name="camera" />}>Photographier un paquet</Button>}>
          Chaque café que vous goûtez vient se ranger ici, avec vos avis.
        </Empty>
      </>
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
      <Segmented label="Filtres" options={filters} value={filter} onChange={pick} />
      {filter === 'calendar' ? <span className="muted">Dans l’ordre des cases · {openedDays(data).size} ouvertes sur {cases}</span>
        : sortedByMatch && <span className="muted">Trié par match duo</span>}
      {!list.length && <p className="muted center">Aucun café ne correspond.</p>}
      <div className="grid">
        {list.map((c, i) => (
          <div key={(cascade ? filter : '') + c.id} className="vt-item" data-cafe={c.id}>
            <CoffeeTile delay={Math.min(i, 8) * 60} animate={cascade} onClick={openCoffee(c.id)} coffee={tileCoffee(data, an, c, ctx.me)} />
          </div>
        ))}
      </div>
    </section>
  );
}
