import test from 'node:test';
import assert from 'node:assert/strict';
import { bestCup, cupWeights, currentCoffee, daysSince, newDraft, normProcess, settingsHint, settingsSummary, shelf, verdictOf, DEFAULT_SETTINGS, VERDICT_LEVELS, SIMPLE_DIMS, DIMS, levelOf, verdictWord } from './model.js';
import { analyse, explainProfile, duoItems, profile, UNLOCK } from './taste.js';

let n = 0;
const cup = (coffeeId, person, verdict, day, grind = 5) => ({
  id: 'c' + n++, coffeeId, person, verdict, drink: 'Espresso', note: '',
  at: `2026-11-${String(day).padStart(2, '0')}T08:00:00.000Z`, settings: { ...DEFAULT_SETTINGS, grind },
});
const coffee = (id, extra = {}) => ({ id, name: id, createdAt: '2026-11-01T00:00:00Z', flecks: [], ...extra });

const data = {
  coffees: [coffee('a', { name: 'Guji Hambela', origin: 'Éthiopie' }), coffee('b', { name: 'Huila' })],
  cups: [cup('a', 'valentin', 8, 17, 5), cup('a', 'valentin', 5, 15, 7), cup('a', 'manon', 7, 16, 6)],
};

test('l’avis sur un café = celui de la dernière tasse de la personne', () => {
  assert.equal(verdictOf(data, 'a', 'valentin'), 8);
  assert.equal(verdictOf(data, 'a', 'manon'), 7);
  assert.equal(verdictOf(data, 'b', 'manon'), undefined);
});
test('réglage idéal = tasse la mieux notée', () => assert.equal(bestCup(data, 'a', 'valentin').settings.grind, 5));
test('brouillon repris de la dernière tasse du café', () => {
  assert.equal(newDraft(data, 'a', 'manon').settings.grind, 6);
  const fresh = newDraft(data, 'b', 'manon');
  assert.equal(fresh.verdict, 5);
  assert.equal(fresh.settings.grind, 5, 'la mouture est un état de la machine : on garde la dernière');
});
test('café en cours', () => assert.equal(currentCoffee(data).id, 'a'));
test('jours depuis torréfaction', () => {
  assert.equal(daysSince('2026-11-02', new Date(2026, 10, 17)), 15);
  assert.equal(daysSince('2026-12-02', new Date(2026, 10, 17)), undefined);
  assert.equal(daysSince(''), undefined);
});
test('process normalisés', () => {
  assert.equal(normProcess('Natural'), 'nature');
  assert.equal(normProcess('Washed'), 'lavé');
  assert.equal(normProcess('Lavé'), 'lavé');
  assert.equal(normProcess('Anaerobic natural'), 'anaérobie');
  assert.equal(normProcess('Red Honey'), 'honey');
});
test('recherche sans accents et filtre par personne', () => {
  assert.deepEqual(shelf(data, { query: 'ethiopie' }).map((c) => c.id), ['a']);
  assert.deepEqual(shelf(data, { filter: 'manon' }).map((c) => c.id), ['a']);
});
test('les tasses qui suivent un changement de mouture comptent moins', () => {
  const w = cupWeights(data);
  const [first, afterChange] = [...data.cups].sort((a, b) => a.at.localeCompare(b.at));
  assert.equal(w[first.id], 1);
  assert.equal(w[afterChange.id], 0.5);
});
test('conseil de mouture après une tasse ratée', () => {
  assert.match(settingsHint(data, 'a', 4, { ...DEFAULT_SETTINGS, grind: 9 }), /mouture 5/);
  assert.equal(settingsHint(data, 'a', 8, { ...DEFAULT_SETTINGS, grind: 9 }), null);
});

// Un palais simulé : Valentin adore le fruité et l'acidité, déteste l'amertume. Manon aime le corps, pas l'acidité.
function palate() {
  const coffees = [];
  const cups = [];
  const specs = [
    { flecks: ['fruity', 'floral'], intensity: { acid: 5, sweet: 3, bitter: 1, body: 2, length: 4 }, process: 'Natural', roast: 'claire', v: 9, m: 4 },
    { flecks: ['fruity'], intensity: { acid: 4, sweet: 3, bitter: 2, body: 2, length: 3 }, process: 'Washed', roast: 'claire', v: 8, m: 5 },
    { flecks: ['nutty', 'roasted'], intensity: { acid: 1, sweet: 3, bitter: 4, body: 5, length: 3 }, process: 'Natural', roast: 'foncée', v: 3, m: 9 },
    { flecks: ['nutty', 'sweet'], intensity: { acid: 2, sweet: 4, bitter: 3, body: 4, length: 3 }, process: 'Washed', roast: 'moyenne', v: 5, m: 8 },
    { flecks: ['fruity', 'sweet'], intensity: { acid: 3, sweet: 4, bitter: 2, body: 3, length: 4 }, process: 'Honey', roast: 'moyenne', v: 8, m: 7 },
    { flecks: ['roasted'], intensity: { acid: 1, sweet: 2, bitter: 5, body: 4, length: 2 }, process: 'Washed', roast: 'foncée', v: 2, m: 6 },
  ];
  specs.forEach((s, i) => {
    coffees.push(coffee('k' + i, { flecks: s.flecks, intensity: s.intensity, process: s.process, roast: s.roast }));
    cups.push(cup('k' + i, 'valentin', s.v, i + 1), cup('k' + i, 'manon', s.m, i + 1));
  });
  coffees.push(coffee('new-fruity', { flecks: ['fruity', 'floral'], intensity: { acid: 5, sweet: 3, bitter: 1, body: 2, length: 4 }, process: 'nature', roast: 'claire' }));
  coffees.push(coffee('new-dark', { flecks: ['roasted', 'nutty'], intensity: { acid: 1, sweet: 3, bitter: 5, body: 5, length: 3 }, process: 'lavé', roast: 'foncée' }));
  return { coffees, cups };
}

test('le profil se débloque au 5e café', () => {
  const d = palate();
  assert.equal(profile(d, 'valentin').count, 6);
  assert.ok(profile(d, 'valentin').active);
  const partial = { ...d, cups: d.cups.filter((c) => c.person !== 'manon' || c.coffeeId < 'k4') };
  assert.equal(profile(partial, 'manon').count, UNLOCK - 1);
  assert.equal(profile(partial, 'manon').active, false);
  assert.equal(analyse(partial).duo(d.coffees[0]), undefined);
});

test('le match suit les goûts de chacun', () => {
  const d = palate();
  const a = analyse(d);
  const fruity = d.coffees.find((c) => c.id === 'new-fruity');
  const dark = d.coffees.find((c) => c.id === 'new-dark');
  assert.ok(a.match(fruity, 'valentin') > 70, 'Valentin aime le fruité : ' + a.match(fruity, 'valentin'));
  assert.ok(a.match(dark, 'valentin') < 30, 'Valentin fuit le torréfié : ' + a.match(dark, 'valentin'));
  assert.ok(a.match(dark, 'manon') > a.match(fruity, 'manon'));
  assert.equal(a.duo(fruity), Math.min(a.match(fruity, 'valentin'), a.match(fruity, 'manon')));
  assert.match(a.reason(fruity), /Valentin/);
});

test('explication lisible et terrain commun', () => {
  const d = palate();
  const a = analyse(d);
  const text = explainProfile(a.profiles.valentin, 'tu');
  assert.match(text, /^Tu aimes /);
  assert.match(text, /Tu évites /);
  assert.match(explainProfile(a.profiles.manon, 'Manon'), /^Manon aime /);
  const items = duoItems(a.profiles);
  assert.ok(Array.isArray(items.shared) && items.valentin.length > 0 && items.manon.length > 0);
});

// ---------- Calendrier de l'Avent ----------
import { calendar, currentPick, dayFor, daysLabel, shelf as shelfOf, todayPick } from './model.js';
import { readFileSync } from 'node:fs';

const advent = JSON.parse(readFileSync(new URL('../data/calendrier-comptoirs-richard-2026.json', import.meta.url)));
const calCoffees = advent.coffees.map((c, i) => coffee('cal' + i, { ...c, roaster: 'Comptoirs Richard' }));
const calData = (cups = []) => ({ coffees: calCoffees, cups });
const idOfDay = (d) => calCoffees.find((c) => c.days.includes(d)).id;

test('le calendrier couvre les 24 cases, une fois chacune', () => {
  const days = calendar(calData()).map((x) => x.day);
  assert.deepEqual(days, Array.from({ length: 24 }, (_, i) => i + 1));
  assert.equal(calCoffees.length, 20);
  assert.equal(daysLabel([1, 21]), 'Jour 1 et 21');
});
test('sans tasse, on commence au jour 1', () => {
  const p = currentPick(calData());
  assert.equal(p.day, 1);
  assert.equal(p.coffee.name, 'Assemblage des Comptoirs');
});
test('sans choix sur ce téléphone, Aujourd’hui reprend le café de la dernière tasse, quel que soit son jour', () => {
  // Jour 3 ouvert le 2, puis retour au jour 1 le 4 : pas d'ordre imposé.
  const cups = [{ ...cup(idOfDay(3), 'manon', 6, 2), day: 3 }, { ...cup(idOfDay(1), 'valentin', 7, 4), day: 1 }];
  assert.equal(currentPick(calData(cups)).day, 1);
});
test('« Verser une tasse » garde ce café sur Aujourd’hui, même d’un jour plus ancien que le dernier sachet ouvert', () => {
  const cups = [{ ...cup(idOfDay(1), 'valentin', 7, 1), day: 1 }, { ...cup(idOfDay(3), 'manon', 6, 2), day: 3 }];
  const d = calData(cups);
  const two = calCoffees.find((c) => c.days.includes(2));
  const p = todayPick(d, { id: two.id, day: dayFor(d, two) });
  assert.equal(p.coffee.id, two.id);
  assert.equal(p.day, 2);
  // Un café choisi puis supprimé : retour au café de la dernière tasse.
  assert.equal(todayPick(d, { id: 'disparu', day: null }).day, 3);
});
test('un café en double reprend la case déjà ouverte', () => {
  const nica = calCoffees.find((c) => c.days.includes(7));
  assert.equal(dayFor(calData(), nica), 7);
  assert.equal(dayFor(calData([{ ...cup(nica.id, 'valentin', 8, 7), day: 22 }]), nica), 22);
});
test('le filtre Calendrier range les cafés dans l’ordre des cases', () => {
  const names = shelfOf(calData(), { filter: 'calendar' }).map((c) => c.name);
  assert.equal(names[0], 'Assemblage des Comptoirs');
  assert.equal(names.at(-1), 'Café de Noël');
});
test('process moussonné reconnu', () => assert.equal(normProcess('Monsooned Malabar'), 'moussonné'));

test('avis en cinq niveaux sur l’échelle de 1 à 9, seuls « Bon » et « J’adore » comptent comme aimés', () => {
  const values = VERDICT_LEVELS.map((o) => o.value);
  assert.deepEqual(values, [2, 4, 5, 7, 9]);
  assert.deepEqual(VERDICT_LEVELS.filter((o) => o.value >= 7).map((o) => o.label), ['Bon', 'J’adore']);
  assert.ok(VERDICT_LEVELS.every((o, i) => levelOf(o.value) === i), 'chaque niveau retombe sur lui-même');
  assert.deepEqual([1, 3, 6, 8].map(verdictWord), ['Pas pour moi', 'Bof', 'Bon', 'Bon']);
  assert.ok(SIMPLE_DIMS.every(([d]) => DIMS.includes(d)));
});
test('résumé du réglage en une ligne', () => {
  assert.equal(settingsSummary({ grind: 5, strength: 3, volume: 40, temp: 'normale' }, 13), 'Mouture 5 sur 13 · arôme standard · 40 ml · température normale');
  assert.match(settingsSummary({ grind: 18, strength: 1, volume: 120, temp: 'haute' }, 13), /^Mouture 13 sur 13 · arôme extra-léger/);
});

test('un nouvel avis remplace l’ancien sur l’étagère, même plus bas', () => {
  const d = { coffees: data.coffees, cups: [cup('b', 'valentin', 7, 10), cup('b', 'valentin', 4, 12)] };
  assert.equal(verdictOf(d, 'b', 'valentin'), 4);
});
