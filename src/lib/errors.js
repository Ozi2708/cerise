// Des erreurs qui disent quoi faire, en français.
const CODES = {
  AUTH_REQUIRED: 'Connecte-toi pour continuer.',
  ALREADY_MEMBER: 'Ce compte a déjà un carnet.',
  INVALID_CODE: 'Ce code ne correspond à aucun carnet. Vérifie les 6 caractères.',
  NOTEBOOK_FULL: 'Ce carnet a déjà ses deux membres.',
  NOTEBOOK_NOT_EMPTY: 'Ton carnet contient déjà des cafés ou des tasses : il ne peut pas être remplacé par un autre.',
  BAD_PERSON: 'Choisis qui tu es.',
  NO_API_KEY: "La lecture des paquets n'est pas encore branchée : il manque la clé Claude dans Supabase (secret ANTHROPIC_API_KEY).",
  BAD_API_KEY: 'La clé Claude enregistrée dans Supabase est refusée. Remplace le secret ANTHROPIC_API_KEY.',
  RATE_LIMIT: 'Claude reçoit trop de demandes. Réessaie dans une minute.',
  CLAUDE_UNREACHABLE: "Claude ne répond pas. Réessaie, ou remplis la fiche à la main.",
  CLAUDE_ERROR: "Claude n'a pas réussi à lire le paquet. Réessaie avec une photo plus nette, ou remplis la fiche à la main.",
  BAD_URL: "Ce lien n'est pas une adresse web valide.",
  PAGE_UNREACHABLE: "La page du torréfacteur ne répond pas. Essaie avec une photo du paquet.",
  NOTHING_TO_READ: 'Ajoute une photo ou un lien.',
  NOT_A_MEMBER: 'Rejoins un carnet avant de lire un paquet.',
};

export function explain(error) {
  const raw = (error && (error.message || error.error || error.code)) || String(error || '');
  const code = Object.keys(CODES).find((c) => raw.includes(c));
  if (code) return CODES[code];
  if (/invalid login credentials/i.test(raw)) return "E-mail ou mot de passe incorrect. Si tu viens de créer ton compte, ouvre d'abord le lien reçu par e-mail.";
  if (/email not confirmed/i.test(raw)) return "Ton adresse n'est pas encore confirmée : ouvre le lien reçu par e-mail (regarde dans les indésirables).";
  if (/already registered|already been registered/i.test(raw)) return 'Ce compte existe déjà : connecte-toi.';
  if (/password should be|weak password|at least 6/i.test(raw)) return 'Choisis un mot de passe d’au moins 8 caractères.';
  if (/rate limit|too many/i.test(raw)) return 'Trop de tentatives. Réessaie dans quelques minutes.';
  if (/invalid email|unable to validate email/i.test(raw)) return 'Cette adresse e-mail est invalide.';
  if (/jwt|invalid api key/i.test(raw)) return 'Ta session a expiré. Reconnecte-toi.';
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(raw) || (typeof navigator !== 'undefined' && !navigator.onLine)) {
    return navigator.onLine === false ? 'Pas de réseau : rien n’a été enregistré. Réessaie une fois connecté.' : 'Le serveur ne répond pas : rien n’a été enregistré. Réessaie dans un instant.';
  }
  if (/row-level security|permission denied/i.test(raw)) return "Ce carnet n'est pas le tien : reconnecte-toi.";
  return raw || 'Ça n’a pas marché. Réessaie dans un instant.';
}
