// Mises à jour de l'app installée : la nouvelle version s'installe seule, et la page se recharge
// quand l'app passe en arrière-plan, jamais sous les doigts.
import { registerSW } from 'virtual:pwa-register';

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let pending = false;
  const reload = () => { if (pending) { pending = false; location.reload(); } };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    pending = true;
    if (document.visibilityState === 'hidden') reload();
  });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') reload(); });

  registerSW({
    immediate: true,
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      setInterval(() => reg.update().catch(() => {}), 15 * 60_000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    },
  });
}
