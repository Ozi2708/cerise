// Règles métier, sans React ni réseau : faciles à tester.
export const PEOPLE = ['valentin', 'manon'];
export const NAMES = { valentin: 'Valentin', manon: 'Manon' };
export const other = (p) => (p === 'valentin' ? 'manon' : 'valentin');

export const DRINKS = ['Espresso', 'Ristretto', 'Lungo', 'Cappuccino', 'Latte macchiato', 'Flat white'];
export const MILK_DRINKS = ['Cappuccino', 'Latte macchiato', 'Flat white'];
export const MILKS = ['Entier', 'Demi-écrémé', 'Végétal'];
export const TEMPS = ['basse', 'normale', 'haute', 'max'];
export const STRENGTHS = ['extra-léger', 'léger', 'standard', 'fort', 'extra-fort'];
export const PROCESSES = ['lavé', 'nature', 'honey', 'anaérobie', 'moussonné'];
export const ROASTS = ['claire', 'moyenne', 'foncée'];
export const ROAST_FOR = ['espresso', 'filtre', 'omni'];
export const DEFAULT_SETTINGS = { grind: 5, strength: 3, volume: 40, temp: 'normale' };
export const DEFAULT_MACHINE = { machine: "De'Longhi", grindSteps: 13 };

export const DIMS = ['acid', 'sweet', 'bitter', 'body', 'length'];
export const DIM_LABELS = { acid: 'Acidité', sweet: 'Douceur', bitter: 'Amertume', body: 'Corps', length: 'Longueur' };
export const DIM_WORDS = {
  acid: ['plate', 'douce', 'présente', 'vive', 'éclatante'],
  sweet: ['absente', 'légère', 'ronde', 'sucrée', 'miellée'],
  bitter: ['aucune', 'légère', 'présente', 'marquée', 'dominante'],
  body: ['aqueux', 'léger', 'moyen', 'rond', 'sirupeux'],
  length: ['fugace', 'courte', 'moyenne', 'longue', 'persistante'],
};
export const JAR = [
  { label: 'Pas assez', value: 'low' },
  { label: 'Juste bien', value: 'ok' },
  { label: 'Trop', value: 'high' },
];
export const JAR_WORDS = { low: 'pas assez', ok: 'juste bien', high: 'trop' };
/**
 * L'avis en cinq niveaux, posés sur l'échelle de 1 à 9 que lit le modèle de goût (7 et plus = aimé).
 * Une tasse entre deux niveaux s'affiche au plus proche. Le design system (LEVELS) suit la même table.
 */
export const VERDICT_LEVELS = [
  { label: 'Pas pour moi', value: 2 },
  { label: 'Bof', value: 4 },
  { label: 'Correct', value: 5 },
  { label: 'Bon', value: 7 },
  { label: 'J’adore', value: 9 },
];
const LEVEL_OF = [0, 0, 1, 1, 2, 3, 3, 3, 4];
/** Le niveau (0 à 4) d'un verdict de 1 à 9. */
export const levelOf = (v) => LEVEL_OF[Math.min(9, Math.max(1, Math.round(v))) - 1];
/** Le mot d'un verdict : « Bon ». */
export const verdictWord = (v) => VERDICT_LEVELS[levelOf(v)].label;

/** Les trois critères gardés en notation simple, avec leur nom de tous les jours. */
export const SIMPLE_DIMS = [['bitter', 'Amer'], ['acid', 'Acide'], ['body', 'Corsé']];
export const NOTATION_MODES = [{ label: 'Simple', value: 'simple' }, { label: 'Expert', value: 'expert' }];

/** Le réglage de la machine en une ligne : « Mouture 5 sur 13 · arôme standard · 40 ml · température normale ». */
export const settingsSummary = (s, grindSteps) =>
  `Mouture ${Math.min(s.grind, grindSteps)} sur ${grindSteps} · arôme ${STRENGTHS[s.strength - 1]} · ${s.volume} ml · température ${s.temp}`;

export const emptyData = () => ({ coffees: [], cups: [] });

const byNewest = (a, b) => b.at.localeCompare(a.at);
const byOldest = (a, b) => a.at.localeCompare(b.at);

export const cupsOf = (data, coffeeId) => data.cups.filter((c) => c.coffeeId === coffeeId).sort(byNewest);
export const hasCups = (data, coffeeId) => data.cups.some((c) => c.coffeeId === coffeeId);

/** L'avis actuel d'une personne sur un café : celui de sa dernière tasse (une moyenne cachait le dernier avis). */
export function verdictOf(data, coffeeId, person) {
  let last;
  for (const c of data.cups) if (c.coffeeId === coffeeId && c.person === person && (!last || c.at > last.at)) last = c;
  return last?.verdict;
}

/** Tasse la mieux notée d'un café (la plus récente à égalité). */
export function bestCup(data, coffeeId, person) {
  return cupsOf(data, coffeeId)
    .filter((c) => !person || c.person === person)
    .reduce((best, c) => (!best || c.verdict > best.verdict ? c : best), undefined);
}

/** Brouillon d'une tasse : on repart du réglage idéal du café (tasse à 7 ou plus), sinon de sa dernière tasse,
 * sinon de la mouture actuelle de la machine. */
export function newDraft(data, coffeeId, person, day = null) {
  const same = cupsOf(data, coffeeId);
  const mine = same.find((c) => c.person === person);
  const lastAny = [...data.cups].sort(byNewest)[0];
  const best = bestCup(data, coffeeId, person) || bestCup(data, coffeeId);
  const base = best && best.verdict >= 7 ? best : mine || same[0];
  const settings = base ? { ...base.settings } : lastAny ? { ...DEFAULT_SETTINGS, grind: lastAny.settings.grind } : { ...DEFAULT_SETTINGS };
  return {
    coffeeId,
    person,
    day,
    verdict: mine?.verdict || 5,
    drink: mine?.drink || 'Espresso',
    milk: mine?.milk || 'Entier',
    settings,
    note: '',
    intensity: null,
    jar: null,
    flecks: null,
  };
}

/** Brouillon pour corriger une tasse déjà enregistrée. */
export const draftFromCup = (cup) => ({
  cupId: cup.id, coffeeId: cup.coffeeId, person: cup.person, day: cup.day ?? null, verdict: cup.verdict, drink: cup.drink,
  milk: cup.milk || 'Entier', settings: { ...cup.settings }, note: cup.note || '',
  intensity: cup.intensity ? { ...cup.intensity } : null, jar: cup.jar ? { ...cup.jar } : null, flecks: cup.flecks ? [...cup.flecks] : null,
});

/** Ce qu'on enregistre d'un brouillon. */
export function cupFromDraft(d) {
  return {
    coffeeId: d.coffeeId, person: d.person, day: d.day ?? null, verdict: d.verdict, drink: d.drink,
    milk: MILK_DRINKS.includes(d.drink) ? d.milk : null,
    settings: { ...d.settings }, note: (d.note || '').trim(),
    intensity: d.intensity, jar: d.jar, flecks: d.flecks,
  };
}

// ---------- Calendrier de l'Avent ----------
/** Les cases du calendrier, dans l'ordre : [{ day, coffee }]. */
export function calendar(data) {
  return data.coffees.flatMap((coffee) => (coffee.days || []).map((day) => ({ day, coffee }))).sort((a, b) => a.day - b.day);
}
export const coffeeOfDay = (data, day) => calendar(data).find((x) => x.day === day)?.coffee;
/** Cases déjà ouvertes : celles d'où vient au moins une tasse. */
export const openedDays = (data) => new Set(data.cups.map((c) => c.day).filter(Boolean));
/** La case à utiliser quand on verse ce café : la dernière ouverte de ses cases, sinon la première. */
export function dayFor(data, coffee) {
  const days = coffee?.days || [];
  if (!days.length) return null;
  const opened = openedDays(data);
  const done = days.filter((d) => opened.has(d));
  return done.length ? Math.max(...done) : Math.min(...days);
}
export const daysLabel = (days) => (days?.length ? 'Jour ' + joinFr(days.map(String)) : '');

/** Le café en cours quand ce téléphone n'en a pas choisi : celui de la dernière tasse (des deux téléphones), sinon la première case du calendrier, sinon le dernier café entré. */
export function currentPick(data) {
  const last = [...data.cups].sort(byNewest)[0];
  const lastCoffee = last && data.coffees.find((c) => c.id === last.coffeeId);
  if (lastCoffee) return { coffee: lastCoffee, day: last.day ?? dayFor(data, lastCoffee) };
  const first = calendar(data)[0];
  if (first) return { coffee: first.coffee, day: first.day };
  const coffee = [...data.coffees].filter((c) => !c.wishlist).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return { coffee, day: null };
}

/**
 * Le café d'« Aujourd'hui » : celui choisi sur ce téléphone (« Verser une tasse », café ajouté) tant qu'il existe,
 * quel que soit son jour de calendrier ; sinon `currentPick`. Le calendrier n'impose aucun ordre.
 */
export function todayPick(data, picked) {
  const chosen = picked && data.coffees.find((c) => c.id === picked.id);
  if (chosen) return { coffee: chosen, day: picked.day ?? dayFor(data, chosen) };
  return currentPick(data);
}
export const currentCoffee = (data) => currentPick(data).coffee;

/** Jours depuis la torréfaction, en jours calendaires. */
export function daysSince(isoDate, now = new Date()) {
  if (!isoDate) return undefined;
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return undefined;
  const diff = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(y, m - 1, d);
  return diff < 0 ? undefined : Math.round(diff / 86400000);
}

/** Process écrit n'importe comment sur le paquet → une des quatre familles. */
export function normProcess(text) {
  const t = norm(text);
  if (!t) return '';
  if (/mousson|monsoon/.test(t)) return 'moussonné';
  if (/anaer|anaér|fermen|carbonic|macerat/.test(t)) return 'anaérobie';
  if (/honey|miel|pulped/.test(t)) return 'honey';
  if (/natur|sec|dry/.test(t)) return 'nature';
  if (/lav|wash|humid/.test(t)) return 'lavé';
  return '';
}

export const norm = (s) => (s || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

/** Poids d'une tasse pour apprendre les goûts. */
export function cupWeights(data) {
  const chrono = [...data.cups].sort(byOldest);
  const best = {};
  for (const c of chrono) if (!best[c.coffeeId] || c.verdict >= best[c.coffeeId].verdict) best[c.coffeeId] = c;
  const w = {};
  chrono.forEach((c, i) => {
    let k = 1;
    // La mouture se règle sur la machine : son effet n'arrive qu'après 2 ou 3 cafés.
    const before = chrono.slice(Math.max(0, i - 2), i);
    if (before.some((p) => p.settings.grind !== c.settings.grind)) k *= 0.5;
    // Une tasse ratée avec un réglage inhabituel ne condamne pas le café.
    const b = best[c.coffeeId];
    if (c.verdict <= 4 && b && b.id !== c.id && Math.abs(b.settings.grind - c.settings.grind) >= 2) k *= 0.5;
    w[c.id] = k;
  });
  return w;
}

/** Conseil de réglage quand une tasse est décevante et qu'un meilleur réglage existe. */
export function settingsHint(data, coffeeId, verdict, settings, excludeCupId) {
  if (verdict > 5) return null;
  const best = cupsOf(data, coffeeId).filter((c) => c.id !== excludeCupId).reduce((b, c) => (!b || c.verdict > b.verdict ? c : b), undefined);
  if (!best || best.verdict < verdict + 2) return null;
  const s = best.settings;
  if (s.grind !== settings.grind) return `Avant d'abandonner ce café, essaie la mouture ${s.grind} : c'est celle de la tasse notée « ${verdictWord(best.verdict)} ».`;
  if (s.strength !== settings.strength) return `Avant d'abandonner ce café, essaie l'arôme ${STRENGTHS[s.strength - 1]} : c'est celui de la tasse notée « ${verdictWord(best.verdict)} ».`;
  if (s.volume !== settings.volume) return `Avant d'abandonner ce café, essaie ${s.volume} ml : c'est la quantité de la tasse notée « ${verdictWord(best.verdict)} ».`;
  return null;
}

export const sameSettings = (a, b) => a && b && a.grind === b.grind && a.strength === b.strength && a.volume === b.volume && a.temp === b.temp;

/** Conseils de machine à la saisie d'un café. */
export function machineAdvice(coffee) {
  const tips = [];
  if (coffee.roast === 'claire' || coffee.roastFor === 'filtre') tips.push('Torréfaction claire : commence avec une mouture fine et un arôme fort, la machine extrait peu ces grains.');
  if (coffee.roast === 'foncée') tips.push('Torréfaction foncée : si les grains sont brillants d’huile, ils encrassent le broyeur.');
  if (coffee.flavored) tips.push('Café aromatisé : les arômes ajoutés laissent des dépôts dans le broyeur.');
  return tips;
}

export function shelf(data, { filter = 'all', query = '', matchOf } = {}) {
  const q = norm(query);
  let list = data.coffees.filter((c) => {
    if (!q) return true;
    const notes = cupsOf(data, c.id).map((x) => x.note).join(' ');
    return norm([c.name, c.roaster, c.origin, c.region, c.process, c.variety, (c.roasterNotes || []).join(' '), notes].join(' ')).includes(q);
  });
  if (filter === 'rebuy') list = list.filter((c) => c.rebuy);
  if (filter === 'calendar') return list.filter((c) => c.days?.length).sort((a, b) => Math.min(...a.days) - Math.min(...b.days));
  if (filter === 'favorite') list = list.filter((c) => c.favorite);
  if (PEOPLE.includes(filter)) {
    return list
      .filter((c) => verdictOf(data, c.id, filter) !== undefined)
      .sort((a, b) => verdictOf(data, b.id, filter) - verdictOf(data, a.id, filter));
  }
  const recent = (c) => cupsOf(data, c.id)[0]?.at || c.createdAt;
  return [...list].sort((a, b) => {
    const ma = matchOf?.(a), mb = matchOf?.(b);
    if (ma !== undefined || mb !== undefined) return (mb ?? -1) - (ma ?? -1);
    return recent(b).localeCompare(recent(a));
  });
}

/** Avis « juste bien / trop / pas assez » le plus fréquent d'une personne sur un critère. */
export function jarOf(data, coffeeId, person, dim) {
  const votes = {};
  for (const c of data.cups) if (c.coffeeId === coffeeId && c.person === person && c.jar?.[dim]) votes[c.jar[dim]] = (votes[c.jar[dim]] || 0) + 1;
  const top = Object.entries(votes).sort((a, b) => b[1] - a[1])[0];
  return top?.[0];
}

/** Arômes relevés sur un café : ceux du paquet et ceux cochés en dégustant, avec leur nombre. */
export function aromaCounts(data, coffee) {
  const counts = {};
  for (const f of coffee.flecks || []) counts[f] = counts[f] || 0;
  for (const c of data.cups) if (c.coffeeId === coffee.id) for (const f of c.flecks || []) counts[f] = (counts[f] || 0) + 1;
  return Object.entries(counts).sort((a, b) => b[1] - a[1]);
}

/** Intensités d'un café : moyenne des dégustations, sinon l'estimation du paquet. */
export function coffeeIntensity(data, coffee) {
  const out = {};
  for (const d of DIMS) {
    const v = data.cups.filter((c) => c.coffeeId === coffee.id && c.intensity?.[d]).map((c) => c.intensity[d]);
    out[d] = v.length ? v.reduce((a, b) => a + b, 0) / v.length : coffee.intensity?.[d] ?? null;
  }
  return out;
}

export function coffeeFlecks(data, coffee) {
  return aromaCounts(data, coffee).map(([f]) => f);
}

export const joinFr = (items) => (items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' et ' + items.at(-1));
export const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
export const plural = (n, one, many) => `${n.toLocaleString('fr-FR')} ${n > 1 ? many : one}`;
