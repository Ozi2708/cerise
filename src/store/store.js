// Les données du carnet. Deux sources possibles : la base partagée (Supabase) ou cet appareil seul.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { DEFAULT_MACHINE, emptyData } from '../model.js';

const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* stockage plein */ } };
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

// ---------- Correspondance base ↔ app ----------
const coffeeIn = (r) => ({
  id: r.id, name: r.name, roaster: r.roaster, origin: r.origin, region: r.region, producer: r.producer, variety: r.variety,
  process: r.process, altitude: r.altitude, roast: r.roast, roastFor: r.roast_for, roasterNotes: r.roaster_notes || [],
  flecks: r.flecks || [], intensity: r.intensity, flavored: r.flavored, roastedOn: r.roasted_on || '', price: r.price === null ? null : Number(r.price),
  weight: r.weight_g, url: r.url, rebuy: r.rebuy, favorite: r.favorite, wishlist: r.wishlist, createdAt: r.created_at,
  days: r.days || [], collection: r.collection || '',
});
const COFFEE_COLS = {
  name: 'name', roaster: 'roaster', origin: 'origin', region: 'region', producer: 'producer', variety: 'variety', process: 'process',
  altitude: 'altitude', roast: 'roast', roastFor: 'roast_for', roasterNotes: 'roaster_notes', flecks: 'flecks', intensity: 'intensity',
  flavored: 'flavored', roastedOn: 'roasted_on', price: 'price', weight: 'weight_g', url: 'url', rebuy: 'rebuy', favorite: 'favorite', wishlist: 'wishlist',
  days: 'days', collection: 'collection',
};
const coffeeOut = (c) => {
  const out = {};
  for (const [k, col] of Object.entries(COFFEE_COLS)) if (k in c) out[col] = k === 'roastedOn' ? c[k] || null : c[k];
  return out;
};
const cupIn = (r) => ({
  id: r.id, coffeeId: r.coffee_id, person: r.person, verdict: r.verdict, drink: r.drink, milk: r.milk,
  settings: { grind: r.grind, strength: r.strength, volume: r.volume, temp: r.temp },
  intensity: r.intensity, jar: r.jar, flecks: r.flecks, note: r.note, at: r.created_at, day: r.day ?? null,
});
const cupOut = (c) => ({
  coffee_id: c.coffeeId, person: c.person, verdict: c.verdict, drink: c.drink, milk: c.milk ?? null,
  grind: c.settings.grind, strength: c.settings.strength, volume: c.settings.volume, temp: c.settings.temp,
  intensity: c.intensity ?? null, jar: c.jar ?? null, flecks: c.flecks ?? null, note: c.note || '', day: c.day ?? null,
});

// ---------- Base partagée ----------
function cloudBackend(member) {
  const nb = member.notebook_id;
  const check = ({ data, error }) => { if (error) throw error; return data; };
  return {
    async load() {
      const [notebook, members, coffees, cups] = await Promise.all([
        supabase.from('notebooks').select('*').eq('id', nb).single().then(check),
        supabase.from('members').select('person, user_id').eq('notebook_id', nb).then(check),
        supabase.from('coffees').select('*').eq('notebook_id', nb).order('created_at').then(check),
        supabase.from('cups').select('*').eq('notebook_id', nb).order('created_at').then(check),
      ]);
      return {
        notebook: { id: notebook.id, code: notebook.code, machine: notebook.machine, grindSteps: notebook.grind_steps },
        members: members.map((m) => m.person),
        data: { coffees: coffees.map(coffeeIn), cups: cups.map(cupIn) },
      };
    },
    async addCoffee(c) {
      return coffeeIn(check(await supabase.from('coffees').insert({ ...coffeeOut(c), notebook_id: nb }).select().single()));
    },
    async updateCoffee(id, patch) {
      return coffeeIn(check(await supabase.from('coffees').update(coffeeOut(patch)).eq('id', id).select().single()));
    },
    async deleteCoffee(id) { check(await supabase.from('coffees').delete().eq('id', id)); },
    async addCup(c) { return cupIn(check(await supabase.from('cups').insert({ ...cupOut(c), notebook_id: nb }).select().single())); },
    async updateCup(id, c) { return cupIn(check(await supabase.from('cups').update(cupOut(c)).eq('id', id).select().single())); },
    async deleteCup(id) { check(await supabase.from('cups').delete().eq('id', id)); },
    async updateNotebook(patch) {
      const row = check(await supabase.from('notebooks').update({ machine: patch.machine, grind_steps: patch.grindSteps }).eq('id', nb).select().single());
      return { id: row.id, code: row.code, machine: row.machine, grindSteps: row.grind_steps };
    },
    subscribe(onChange) {
      const ch = supabase.channel('carnet-' + nb);
      for (const table of ['coffees', 'cups', 'members']) {
        ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: `notebook_id=eq.${nb}` }, onChange);
      }
      ch.subscribe();
      return () => supabase.removeChannel(ch);
    },
    cacheKey: 'cerise.cache.' + nb,
  };
}

// ---------- Cet appareil seul ----------
const LOCAL = 'cerise.local.v1';
function localBackend() {
  const get = () => read(LOCAL, { data: emptyData(), notebook: { id: 'local', code: '', ...DEFAULT_MACHINE } });
  const save = (fn) => { const s = get(); const next = fn(s); write(LOCAL, next); return next; };
  return {
    async load() { const s = get(); return { ...s, members: ['valentin', 'manon'] }; },
    async addCoffee(c) {
      const coffee = { rebuy: false, favorite: false, wishlist: false, roasterNotes: [], flecks: [], days: [], collection: '', ...c, id: uid(), createdAt: new Date().toISOString() };
      save((s) => ({ ...s, data: { ...s.data, coffees: [...s.data.coffees, coffee] } }));
      return coffee;
    },
    async updateCoffee(id, patch) {
      let out;
      save((s) => ({ ...s, data: { ...s.data, coffees: s.data.coffees.map((c) => (c.id === id ? (out = { ...c, ...patch }) : c)) } }));
      return out;
    },
    async deleteCoffee(id) {
      save((s) => ({ ...s, data: { coffees: s.data.coffees.filter((c) => c.id !== id), cups: s.data.cups.filter((c) => c.coffeeId !== id) } }));
    },
    async addCup(c) {
      const cup = { ...c, id: uid(), at: new Date().toISOString() };
      save((s) => ({ ...s, data: { ...s.data, cups: [...s.data.cups, cup] } }));
      return cup;
    },
    async updateCup(id, c) {
      let out;
      save((s) => ({ ...s, data: { ...s.data, cups: s.data.cups.map((x) => (x.id === id ? (out = { ...x, ...c, id, at: x.at }) : x)) } }));
      return out;
    },
    async deleteCup(id) { save((s) => ({ ...s, data: { ...s.data, cups: s.data.cups.filter((c) => c.id !== id) } })); },
    async updateNotebook(patch) { return save((s) => ({ ...s, notebook: { ...s.notebook, ...patch } })).notebook; },
    subscribe() { return () => {}; },
    cacheKey: null,
  };
}

/** Le carnet : données, état du chargement et actions qui attendent la réponse avant d'afficher « enregistré ». */
export function useNotebook(member) {
  const backend = useMemo(() => (member === 'local' ? localBackend() : member ? cloudBackend(member) : null), [member]);
  const cached = backend?.cacheKey ? read(backend.cacheKey, null) : null;
  const [state, setState] = useState(() => (cached ? { status: 'ready', stale: true, ...cached } : { status: 'loading' }));
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    if (!backend) return;
    try {
      const fresh = await backend.load();
      if (!alive.current) return;
      setState({ status: 'ready', stale: false, ...fresh });
      if (backend.cacheKey) write(backend.cacheKey, fresh);
    } catch (error) {
      if (alive.current) setState((s) => (s.status === 'ready' ? { ...s, stale: true, error } : { status: 'error', error }));
    }
  }, [backend]);

  useEffect(() => {
    alive.current = true;
    if (!backend) return undefined;
    refresh();
    let timer;
    const later = () => { clearTimeout(timer); timer = setTimeout(refresh, 400); };
    const unsubscribe = backend.subscribe(later);
    const onVisible = () => document.visibilityState === 'visible' && refresh();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', refresh);
    return () => {
      alive.current = false;
      clearTimeout(timer);
      unsubscribe();
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', refresh);
    };
  }, [backend, refresh]);

  const patch = (fn) => setState((s) => (s.status === 'ready' ? { ...s, data: fn(s.data) } : s));
  const actions = useMemo(() => backend && {
    refresh,
    async addCoffee(c) { const out = await backend.addCoffee(c); patch((d) => ({ ...d, coffees: [...d.coffees, out] })); return out; },
    async updateCoffee(id, p) { const out = await backend.updateCoffee(id, p); patch((d) => ({ ...d, coffees: d.coffees.map((c) => (c.id === id ? out : c)) })); return out; },
    async deleteCoffee(id) { await backend.deleteCoffee(id); patch((d) => ({ coffees: d.coffees.filter((c) => c.id !== id), cups: d.cups.filter((c) => c.coffeeId !== id) })); },
    async addCup(c) { const out = await backend.addCup(c); patch((d) => ({ ...d, cups: [...d.cups, out] })); return out; },
    async updateCup(id, c) { const out = await backend.updateCup(id, c); patch((d) => ({ ...d, cups: d.cups.map((x) => (x.id === id ? out : x)) })); return out; },
    async deleteCup(id) { await backend.deleteCup(id); patch((d) => ({ ...d, cups: d.cups.filter((c) => c.id !== id) })); },
    async updateNotebook(p) { const out = await backend.updateNotebook(p); setState((s) => ({ ...s, notebook: out })); return out; },
  }, [backend, refresh]);

  return { ...state, actions };
}
