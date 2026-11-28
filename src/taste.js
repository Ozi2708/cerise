// Profils de goût et match : un modèle simple, explicable, sans dépendance.
import { DIMS, NAMES, PEOPLE, ROASTS, PROCESSES, cap, coffeeFlecks, coffeeIntensity, cupWeights, joinFr, normProcess } from './model.js';

export const UNLOCK = 5;
const FAMS = ['floral', 'fruity', 'sour', 'green', 'roasted', 'spices', 'nutty', 'sweet', 'other'];

export const FEATURES = [
  ...DIMS.map((d) => ({ key: 'i:' + d, kind: 'int', id: d })),
  ...FAMS.map((f) => ({ key: 'a:' + f, kind: 'aroma', id: f })),
  ...PROCESSES.map((p) => ({ key: 'p:' + p, kind: 'process', id: p })),
  ...ROASTS.map((r) => ({ key: 'r:' + r, kind: 'roast', id: r })),
];

// Ce que la personne aime ou évite (profil), et ce qu'un café a ou n'a pas (raison du match).
const LIKE = {
  'i:acid': ['l’acidité vive', 'l’acidité vive'], 'i:sweet': ['la douceur', 'les cafés très doux'], 'i:bitter': ['l’amertume', 'l’amertume'],
  'i:body': ['le corps rond', 'les cafés corsés'], 'i:length': ['les finales longues', 'les finales longues'],
  'a:floral': 'le floral', 'a:fruity': 'le fruité', 'a:sour': 'l’acidulé', 'a:green': 'le végétal', 'a:roasted': 'le torréfié',
  'a:spices': 'l’épicé', 'a:nutty': 'la noisette et le cacao', 'a:sweet': 'le sucré',
  'p:lavé': 'les process lavés', 'p:nature': 'les process nature', 'p:honey': 'les process honey', 'p:anaérobie': 'les fermentations anaérobies', 'p:moussonné': 'les cafés moussonnés',
  'r:claire': 'les torréfactions claires', 'r:moyenne': 'les torréfactions moyennes', 'r:foncée': 'les torréfactions foncées',
};
export const SHORT = {
  'i:acid': ['Acidité vive', 'Peu d’acidité'], 'i:sweet': ['Douceur', 'Peu sucré'], 'i:bitter': ['Amertume', 'Peu d’amertume'],
  'i:body': ['Corps rond', 'Corps léger'], 'i:length': ['Finale longue', 'Finale courte'],
  'a:floral': 'Floral', 'a:fruity': 'Fruité', 'a:sour': 'Acidulé', 'a:green': 'Végétal', 'a:roasted': 'Torréfié', 'a:spices': 'Épicé',
  'a:nutty': 'Noisette, cacao', 'a:sweet': 'Sucré', 'p:lavé': 'Lavé', 'p:nature': 'Nature', 'p:honey': 'Honey', 'p:anaérobie': 'Anaérobie', 'p:moussonné': 'Moussonné',
  'r:claire': 'Torréfaction claire', 'r:moyenne': 'Torréfaction moyenne', 'r:foncée': 'Torréfaction foncée',
};
const HAS = {
  'i:acid': ['son acidité vive', 'son acidité discrète'], 'i:sweet': ['sa douceur', 'son manque de douceur'],
  'i:bitter': ['son amertume', 'sa faible amertume'], 'i:body': ['son corps rond', 'son corps léger'], 'i:length': ['sa finale longue', 'sa finale courte'],
  'a:floral': 'son floral', 'a:fruity': 'son fruité', 'a:sour': 'son côté acidulé', 'a:green': 'son côté végétal', 'a:roasted': 'son côté torréfié',
  'a:spices': 'son côté épicé', 'a:nutty': 'ses notes de noisette et de cacao', 'a:sweet': 'son côté sucré',
  'p:lavé': 'son process lavé', 'p:nature': 'son process nature', 'p:honey': 'son process honey', 'p:anaérobie': 'sa fermentation anaérobie', 'p:moussonné': 'son côté moussonné',
  'r:claire': 'sa torréfaction claire', 'r:moyenne': 'sa torréfaction moyenne', 'r:foncée': 'sa torréfaction foncée',
};

/** Le café en chiffres : intensités (1 à 5, null si inconnues), arômes, process, torréfaction en 0/1. */
export function features(data, coffee) {
  const intensity = coffeeIntensity(data, coffee);
  const flecks = coffeeFlecks(data, coffee);
  const process = normProcess(coffee.process);
  return FEATURES.map((f) => {
    if (f.kind === 'int') return intensity[f.id] ?? null;
    if (f.kind === 'aroma') return flecks.includes(f.id) ? 1 : 0;
    if (f.kind === 'process') return process === f.id ? 1 : 0;
    return coffee.roast === f.id ? 1 : 0;
  });
}

/** Une ligne par café goûté par la personne : verdict moyen pondéré. */
export function rows(data, person, weights = cupWeights(data)) {
  const by = {};
  for (const c of data.cups) {
    if (c.person !== person) continue;
    const w = weights[c.id] ?? 1;
    const r = (by[c.coffeeId] ||= { coffeeId: c.coffeeId, sum: 0, w: 0, n: 0 });
    r.sum += w * c.verdict;
    r.w += w;
    r.n += 1;
  }
  return Object.values(by).map((r) => ({ coffeeId: r.coffeeId, y: r.sum / r.w, weight: Math.min(3, r.w), n: r.n }));
}

function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    const piv = M[c][c] || 1e-9;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = M[r][c] / piv;
      if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  return M.map((row, i) => row[n] / (row[i] || 1e-9));
}

/** Profil d'une personne : régression ridge sur ses verdicts. */
export function profile(data, person, weights = cupWeights(data)) {
  const rs = rows(data, person, weights);
  const count = rs.length;
  const base = { person, count, active: count >= UNLOCK, beta: {}, mu: {}, sd: {} };
  if (!count) return { ...base, mean: 5, sigma: 2 };
  const W = rs.reduce((a, r) => a + r.weight, 0);
  const mean = rs.reduce((a, r) => a + r.weight * r.y, 0) / W;
  const coffees = Object.fromEntries(data.coffees.map((c) => [c.id, c]));
  const X = rs.map((r) => (coffees[r.coffeeId] ? features(data, coffees[r.coffeeId]) : FEATURES.map(() => null)));
  const cols = [];
  FEATURES.forEach((f, j) => {
    const known = rs.map((r, i) => [X[i][j], r.weight]).filter(([v]) => v !== null);
    if (known.length < 2) return;
    const kw = known.reduce((a, [, w]) => a + w, 0);
    const mu = known.reduce((a, [v, w]) => a + v * w, 0) / kw;
    const sd = Math.sqrt(known.reduce((a, [v, w]) => a + w * (v - mu) ** 2, 0) / kw);
    if (sd < 1e-6) return;
    base.mu[f.key] = mu;
    base.sd[f.key] = sd;
    cols.push(j);
  });
  const Z = X.map((x) => cols.map((j) => (x[j] === null ? 0 : (x[j] - base.mu[FEATURES[j].key]) / base.sd[FEATURES[j].key])));
  const lambda = 2;
  const A = cols.map((_, a) => cols.map((_, b) => rs.reduce((s, r, i) => s + r.weight * Z[i][a] * Z[i][b], 0) + (a === b ? lambda : 0)));
  const v = cols.map((_, a) => rs.reduce((s, r, i) => s + r.weight * Z[i][a] * (r.y - mean), 0));
  const beta = cols.length ? solve(A, v) : [];
  cols.forEach((j, a) => { base.beta[FEATURES[j].key] = beta[a]; });
  const resid = rs.reduce((s, r, i) => s + r.weight * (r.y - mean - Z[i].reduce((t, z, a) => t + z * beta[a], 0)) ** 2, 0) / W;
  return { ...base, mean, sigma: Math.max(1.1, Math.sqrt(resid + 0.8)) };
}

function contributions(p, x) {
  return FEATURES.map((f, j) => {
    const b = p.beta[f.key];
    if (b === undefined || x[j] === null) return { key: f.key, kind: f.kind, c: 0, up: false };
    const z = (x[j] - p.mu[f.key]) / p.sd[f.key];
    return { key: f.key, kind: f.kind, c: b * z, up: z > 0 };
  });
}

const clip = (v) => Math.min(9, Math.max(1, v));
const phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
function erf(x) {
  const t = 1 / (1 + 0.3275911 * Math.abs(x));
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return x >= 0 ? y : -y;
}

export function predict(p, x) {
  return clip(p.mean + contributions(p, x).reduce((s, k) => s + k.c, 0));
}

/** Tous les calculs dérivés des données, une seule fois par rendu. */
export function analyse(data) {
  const weights = cupWeights(data);
  const profiles = Object.fromEntries(PEOPLE.map((p) => [p, profile(data, p, weights)]));
  const rowIndex = Object.fromEntries(PEOPLE.map((p) => [p, Object.fromEntries(rows(data, p, weights).map((r) => [r.coffeeId, r]))]));
  const cache = {};
  const featuresOf = (coffee) => (cache[coffee.id] ||= features(data, coffee));

  /** Chance (0-100) que la personne note ce café 7/9 ou plus. */
  function match(coffee, person) {
    const p = profiles[person];
    if (!p.active) return undefined;
    let y = predict(p, featuresOf(coffee));
    const known = rowIndex[person][coffee.id];
    if (known) y = (known.weight * known.y + y) / (known.weight + 1);
    return Math.round(100 * (1 - phi((6.5 - y) / p.sigma)));
  }
  const duo = (coffee) => {
    const v = match(coffee, 'valentin'), m = match(coffee, 'manon');
    return v === undefined || m === undefined ? undefined : Math.min(v, m);
  };

  /** Pourquoi ce match, en une ou deux phrases. */
  function reason(coffee) {
    const x = featuresOf(coffee);
    const parts = [];
    for (const person of PEOPLE) {
      const p = profiles[person];
      if (!p.active) continue;
      const cs = contributions(p, x).filter((k) => (k.kind === 'int' || k.up) && k.key !== 'a:other');
      const pick = (sign) => cs.filter((k) => sign * k.c > 0.15).sort((a, b) => sign * (b.c - a.c)).slice(0, 2).map(hasPhrase);
      const pos = pick(1), neg = pick(-1);
      const name = NAMES[person];
      if (pos.length) parts.push(`${cap(joinFr(pos))} ${pos.length > 1 ? 'plaisent' : 'plaît'} à ${name}.`);
      if (neg.length) parts.push(`${cap(joinFr(neg))} ${neg.length > 1 ? 'freinent' : 'freine'} ${name}.`);
    }
    return parts.join(' ') || undefined;
  }

  return { profiles, match, duo, reason, weights };
}

const hasPhrase = (k) => (Array.isArray(HAS[k.key]) ? HAS[k.key][k.up ? 0 : 1] : HAS[k.key]);
const isSigned = (key) => key.startsWith('i:');

/** Les goûts d'une personne, triés : ce qu'elle aime (b > 0) et ce qu'elle évite (b < 0). */
export function tastes(p, limit = 3) {
  const entries = Object.entries(p.beta).filter(([k]) => k !== 'a:other');
  const likes = entries.filter(([, b]) => b > 0.15).sort((a, b) => b[1] - a[1]).slice(0, limit);
  const avoids = entries.filter(([, b]) => b < -0.15).sort((a, b) => a[1] - b[1]).slice(0, limit);
  return { likes, avoids };
}

/** « Tu aimes l'acidité vive et le fruité. Tu évites l'amertume. » */
export function explainProfile(p, subject) {
  const { likes, avoids } = tastes(p, 3);
  const tu = subject === 'tu';
  const word = (k, liked) => (isSigned(k) ? LIKE[k][liked ? 0 : 1] : LIKE[k]);
  const out = [];
  if (likes.length) out.push(`${tu ? 'Tu aimes' : `${subject} aime`} ${joinFr(likes.slice(0, 3).map(([k]) => word(k, true)))}.`);
  if (avoids.length) out.push(`${tu ? 'Tu évites' : `${subject} évite`} ${joinFr(avoids.slice(0, 2).map(([k]) => word(k, false)))}.`);
  return out.join(' ') || 'Pas encore de préférence nette : continue de noter.';
}

/** Libellés courts pour le terrain commun. */
export function duoItems(profiles) {
  const v = profiles.valentin, m = profiles.manon;
  const short = (k, liked = true) => (isSigned(k) ? SHORT[k][liked ? 0 : 1] : SHORT[k]);
  const shared = Object.keys(v.beta)
    .filter((k) => k !== 'a:other' && v.beta[k] > 0.15 && m.beta[k] > 0.15)
    .sort((a, b) => Math.min(m.beta[b], v.beta[b]) - Math.min(m.beta[a], v.beta[a]));
  const sharedAvoid = Object.keys(v.beta)
    .filter((k) => k !== 'a:other' && v.beta[k] < -0.15 && m.beta[k] < -0.15)
    .map((k) => (isSigned(k) ? SHORT[k][1] : 'Pas de ' + SHORT[k].toLowerCase()));
  const own = (p, q) => tastes(p, 6).likes.map(([k]) => k).filter((k) => !shared.includes(k) && !(q.beta[k] > 0.15)).slice(0, 3).map((k) => short(k));
  const apart = Object.keys(v.beta)
    .filter((k) => k !== 'a:other' && m.beta[k] !== undefined && v.beta[k] * m.beta[k] < 0 && Math.abs(v.beta[k] - m.beta[k]) > 0.5)
    .sort((a, b) => Math.abs(v.beta[b] - m.beta[b]) - Math.abs(v.beta[a] - m.beta[a]))
    .slice(0, 3)
    .map((k) => ({ key: k, label: short(k), fan: v.beta[k] > 0 ? 'valentin' : 'manon' }));
  return { shared: [...shared.map((k) => short(k)), ...sharedAvoid].slice(0, 3), valentin: own(v, m), manon: own(m, v), apart };
}

/** Intensités préférées : moyenne des cafés notés 7 ou plus. */
export function idealIntensity(data, person, weights) {
  const loved = rows(data, person, weights).filter((r) => r.y >= 7);
  const out = {};
  for (const d of DIMS) {
    let s = 0, w = 0;
    for (const r of loved) {
      const coffee = data.coffees.find((c) => c.id === r.coffeeId);
      const v = coffee && coffeeIntensity(data, coffee)[d];
      if (v) { s += v * r.weight; w += r.weight; }
    }
    out[d] = w ? s / w : null;
  }
  return out;
}

export const band = (m) => (m === undefined ? '' : m >= 70 ? 'Très bon match' : m >= 40 ? 'Match moyen' : 'Match faible');
