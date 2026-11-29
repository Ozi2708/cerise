// Navigation adossée à l'historique du navigateur, avec transitions entre écrans.
// Sur Android, le bouton retour et le swipe depuis le bord déclenchent `popstate` : chaque écran
// est une entrée d'historique, donc le retour système revient à l'écran précédent et ne quitte
// l'app que depuis l'accueil.
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const depth = () => history.state?.cerise ?? 0;
let pendingReset = null;
let shownPath = typeof location !== 'undefined' ? location.pathname : '/';

// ---------- Mouvement ----------
// Onglets dans l'ordre de la barre : on glisse vers la gauche ou la droite selon le sens.
const TABS = ['/', '/etagere', '/duo', '/essayer'];
// Écrans qui montent du bas comme une feuille.
const SHEETS = /^\/(photo|fiche|noter)(\/|$)/;
const HERO = 'cafe-glass';
let heroSource = null;

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Le type de mouvement entre deux écrans. */
function motionFor(from, to, goingBack) {
  const a = TABS.indexOf(from), b = TABS.indexOf(to);
  if (a >= 0 && b >= 0) return b > a ? 'tab-next' : 'tab-prev';
  if (goingBack) return SHEETS.test(from) ? 'sheet-down' : 'back';
  return SHEETS.test(to) ? 'sheet-up' : 'forward';
}

const name = (el) => { if (el) el.style.viewTransitionName = HERO; };
const cafeId = (path) => path.match(/^\/cafe\/([^/]+)/)?.[1];

/** Le verre d'un café passe de la liste à sa fiche, et revient. */
function heroHooks(from, to) {
  if (heroSource && cafeId(to)) {
    const source = heroSource;
    return { before: () => name(source), after: () => name(document.querySelector('.hero-glass')) };
  }
  const id = cafeId(from);
  if (id && !cafeId(to)) {
    return {
      before: () => name(document.querySelector('.hero-glass')),
      after: () => name(document.querySelector(`[data-cafe="${CSS.escape(id)}"] .cr-cup`)),
    };
  }
  return {};
}

/** Applique le changement d'écran, animé si le navigateur le permet. */
function transition(from, to, goingBack, update, { animate = true } = {}) {
  const hooks = heroHooks(from, to);
  heroSource = null;
  const run = () => flushSync(update);
  if (!animate || !document.startViewTransition || reducedMotion() || from === to) return run();
  const root = document.documentElement;
  root.dataset.motion = motionFor(from, to, goingBack);
  hooks.before?.();
  const vt = document.startViewTransition(() => { run(); hooks.after?.(); });
  vt.finished.finally(() => {
    delete root.dataset.motion;
    document.querySelectorAll('[style*="view-transition-name"]').forEach((el) => { el.style.viewTransitionName = ''; });
  });
}

/** À appeler juste avant d'ouvrir une fiche café depuis une liste : son verre s'envolera jusqu'à la fiche. */
export function heroFrom(element) {
  heroSource = element?.querySelector?.('.cr-cup') || null;
}

/** Ouvre la fiche d'un café depuis une tuile ; son verre s'envole jusqu'à la fiche. */
export const openCoffee = (id) => (e) => { heroFrom(e.currentTarget); navigate('/cafe/' + id); };

if (typeof window !== 'undefined') {
  if (history.state?.cerise === undefined) history.replaceState({ ...history.state, cerise: 0 }, '');
  history.scrollRestoration = 'manual';
  window.addEventListener('popstate', (event) => {
    const from = shownPath;
    // Android a déjà animé le geste retour : on n'en rajoute pas par-dessus.
    transition(from, location.pathname, true, () => {
      if (pendingReset !== null && depth() === 0) {
        const path = pendingReset;
        pendingReset = null;
        history.replaceState({ cerise: 0 }, '', path);
      }
      shownPath = location.pathname;
      emit();
      window.scrollTo(0, history.state?.y || 0);
    }, { animate: !event.hasUAVisualTransition });
  });
}

// Chemin en cours d'ouverture : l'écran change à l'image suivante, un double tap ne doit pas empiler deux fois.
let opening = null;

export function navigate(path, { replace = false } = {}) {
  if (path === (opening ?? location.pathname + location.search)) return;
  opening = path;
  const from = shownPath;
  const to = path.split('?')[0];
  transition(from, to, false, () => {
    opening = null;
    if (replace) history.replaceState({ cerise: depth() }, '', path);
    else {
      history.replaceState({ ...history.state, y: window.scrollY }, '');
      history.pushState({ cerise: depth() + 1 }, '', path);
    }
    shownPath = location.pathname;
    emit();
    window.scrollTo(0, 0);
  });
}

/** Bouton retour de l'interface : revient en arrière si l'écran précédent est dans l'app. */
export function back(fallback = '/') {
  if (depth() > 0) history.back();
  else navigate(fallback, { replace: true });
}

/** Repart de la racine : après un enregistrement, le retour ne ramène pas au formulaire. */
export function reset(path) {
  const d = depth();
  if (d === 0) return navigate(path, { replace: true });
  pendingReset = path;
  history.go(-d);
}

/** Onglets : depuis l'accueil on empile (le retour y revient), entre onglets on remplace. */
export function goTab(path) {
  if (location.pathname === path) return;
  if (path === '/') return depth() > 0 ? reset('/') : navigate('/', { replace: true });
  navigate(path, { replace: location.pathname !== '/' && depth() > 0 });
}

export function useRoute() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => listeners.delete(l);
  }, []);
  const parts = location.pathname.replace(/^\/+|\/+$/g, '').split('/');
  return { page: parts[0] || '', id: parts[1] ? decodeURIComponent(parts[1]) : undefined, path: location.pathname };
}

/** Lien interne qui passe par l'historique. */
export function linkProps(path, opts) {
  return {
    href: path,
    onClick: (e) => {
      if (e.metaKey || e.ctrlKey || e.button !== 0) return;
      e.preventDefault();
      navigate(path, opts);
    },
  };
}
