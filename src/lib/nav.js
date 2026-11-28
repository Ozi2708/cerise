// Navigation adossée à l'historique du navigateur.
// Sur Android, le bouton retour et le swipe depuis le bord déclenchent `popstate` : chaque écran
// est une entrée d'historique, donc le retour système revient à l'écran précédent et ne quitte
// l'app que depuis l'accueil.
import { useEffect, useState } from 'react';

const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const depth = () => history.state?.cerise ?? 0;
let pendingReset = null;

if (typeof window !== 'undefined') {
  if (history.state?.cerise === undefined) history.replaceState({ ...history.state, cerise: 0 }, '');
  window.addEventListener('popstate', () => {
    if (pendingReset !== null && depth() === 0) {
      const path = pendingReset;
      pendingReset = null;
      history.replaceState({ cerise: 0 }, '', path);
    }
    emit();
  });
}

export function navigate(path, { replace = false } = {}) {
  if (path === location.pathname + location.search) return;
  if (replace) history.replaceState({ cerise: depth() }, '', path);
  else history.pushState({ cerise: depth() + 1 }, '', path);
  emit();
  window.scrollTo(0, 0);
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
