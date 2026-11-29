import { useCallback, useEffect, useMemo, useState } from 'react';
import { isCloud } from './lib/supabase.js';
import { navigate, useRoute } from './lib/nav.js';
import { explain } from './lib/errors.js';
import { useNotebook } from './store/store.js';
import { useSession } from './store/session.js';
import { FeedbackProvider, Splash, TabBar, TopBar, Button, useFeedback } from './components/ui.jsx';
import { cupFromDraft, currentPick, draftFromCup, lastOpenedDay, newDraft, NAMES } from './model.js';
import { analyse, UNLOCK } from './taste.js';
import { Auth, NewPassword } from './screens/Auth.jsx';
import { Pair, Invite, JOIN_KEY, clearPendingCode } from './screens/Pair.jsx';
import { Today } from './screens/Today.jsx';
import { Detail } from './screens/Detail.jsx';
import { Capture } from './screens/Capture.jsx';
import { CoffeeForm, fromFiche } from './screens/CoffeeForm.jsx';
import { Shelf } from './screens/Shelf.jsx';
import { Coffee, NotFound } from './screens/Coffee.jsx';
import { Duo } from './screens/Duo.jsx';
import { Try } from './screens/Try.jsx';
import { Profile } from './screens/Profile.jsx';

const read = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };
const write = (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* plein */ } };
const DRAFT_TTL = 6 * 3600_000;

// Lien d'invitation : le code est gardé jusqu'à la fin de l'inscription.
{
  const m = location.pathname.match(/^\/rejoindre\/([A-Za-z0-9]{6})/);
  if (m) {
    try { localStorage.setItem(JOIN_KEY, m[1].toUpperCase()); } catch { /* rien */ }
    history.replaceState({ cerise: 0 }, '', '/');
  }
}

export default function App() {
  return (
    <FeedbackProvider>
      {isCloud ? <CloudApp /> : <Main member="local" mode="local" />}
    </FeedbackProvider>
  );
}

function CloudApp() {
  const s = useSession();
  if (s.recovery && s.session) return <NewPassword onDone={s.endRecovery} />;
  if (s.status === 'loading') return <Splash />;
  if (s.status === 'out') return <Auth />;
  if (s.status === 'error') return <Failure error={s.error} retry={s.reloadMember} signOut={s.signOut} />;
  if (s.status === 'unpaired') return <Pair email={s.session.user.email} onPaired={s.reloadMember} onSignOut={s.signOut} />;
  // Un autre carnet = un autre écran : brouillon, sachet choisi et cache repartent de zéro.
  return <Main key={s.member.notebook_id} member={s.member} mode="cloud" session={s} />;
}

function Failure({ error, retry, signOut }) {
  return (
    <main className="auth">
      <h1 className="display">Le carnet ne s’ouvre pas</h1>
      <p role="alert">{explain(error)}</p>
      <Button size="lg" block onClick={retry}>Réessayer</Button>
      {signOut && <Button variant="quiet" onClick={signOut}>Se déconnecter</Button>}
    </main>
  );
}

function Main({ member, mode, session }) {
  const nb = useNotebook(member);
  const route = useRoute();
  const { toast } = useFeedback();
  const [localMe, setLocalMe] = useState(() => read('cerise.person', 'valentin'));
  // Notation simple (par défaut) ou expert : un choix de ce téléphone, les tasses sont les mêmes.
  const [level, setLevel] = useState(() => (read('cerise.level', 'simple') === 'expert' ? 'expert' : 'simple'));
  const me = mode === 'cloud' ? member.person : localMe;
  const [noter, setNoter] = useState(me);
  const [picked, setPicked] = useState(() => {
    const v = read('cerise.active', null);
    return typeof v === 'string' ? { id: v, day: null } : v;
  });
  const [draftStore, setDraftStore] = useState(() => {
    const d = read('cerise.draft', null);
    return d && Date.now() - d.savedAt < DRAFT_TTL ? d : null;
  });
  const [edit, setEdit] = useState(null);
  const [prefill, setPrefill] = useState(null);

  useEffect(() => { setNoter(me); }, [me]);
  // Une invitation reçue reste proposée tant que son carnet est vide : on peut encore rejoindre l'autre.
  const alone = mode === 'cloud' && !!nb.data && !nb.data.coffees.length && !nb.data.cups.length && (nb.members || []).length <= 1;
  useEffect(() => {
    if (mode === 'cloud' && nb.data && !alone) clearPendingCode();
  }, [mode, nb.data, alone]);

  const data = nb.data;
  const an = useMemo(() => (data ? analyse(data) : null), [data]);

  const coffeeById = (id) => data?.coffees.find((c) => c.id === id);
  // Le café choisi sur ce téléphone, sauf si un sachet plus récent du calendrier a été ouvert depuis (ici ou sur l'autre téléphone).
  let pick = data ? currentPick(data) : { coffee: null, day: null };
  const pickedCoffee = picked && coffeeById(picked.id);
  if (pickedCoffee && !(picked.day && lastOpenedDay(data) > picked.day)) pick = { coffee: pickedCoffee, day: picked.day ?? null };
  const active = pick.coffee;
  const activeDay = pick.day;
  const draft = active && data
    ? draftStore && draftStore.coffeeId === active.id && draftStore.person === noter && (draftStore.day ?? null) === activeDay && !draftStore.cupId
      ? draftStore
      : newDraft(data, active.id, noter, activeDay)
    : null;

  const updateDraft = useCallback((patch) => {
    setDraftStore((prev) => {
      const base = prev && prev.coffeeId === draft?.coffeeId && prev.person === draft?.person && (prev.day ?? null) === (draft?.day ?? null) && !prev.cupId ? prev : draft;
      const next = { ...base, ...patch, savedAt: Date.now() };
      write('cerise.draft', next);
      return next;
    });
  }, [draft]);

  async function saveDraft(d = draft) {
    const isNewForPerson = !d.cupId && !data.cups.some((c) => c.coffeeId === d.coffeeId && c.person === d.person);
    const unlocking = isNewForPerson && an.profiles[d.person].count === UNLOCK - 1;
    try {
      const cup = cupFromDraft(d);
      const saved = d.cupId ? await nb.actions.updateCup(d.cupId, cup) : await nb.actions.addCup(cup);
      if (d.cupId) setEdit(null);
      else {
        const next = { ...d, note: '', savedAt: Date.now() };
        setDraftStore(next);
        write('cerise.draft', next);
      }
      if (unlocking) toast(`Le profil de ${NAMES[d.person]} est prêt. Va voir l’onglet Duo.`);
      else if (d.cupId) toast('Tasse corrigée.');
      return saved;
    } catch (e) {
      toast(explain(e), 'error');
      return null;
    }
  }

  const ctx = {
    mode, me, noter, setNoter, data, an, actions: nb.actions, notebook: nb.notebook, members: nb.members || [],
    draft, updateDraft, saveDraft, activeDay, level, alone, onJoined: session?.reloadMember,
    setLevel: (l) => { setLevel(l); write('cerise.level', l); },
    setMe: (p) => { setLocalMe(p); write('cerise.person', p); },
    setActive: (id, day = null) => { const v = { id, day }; setPicked(v); write('cerise.active', v); },
    editCup: (cup) => { setEdit(draftFromCup(cup)); navigate('/noter/' + cup.id); },
  };

  if (nb.status === 'error') return <Failure error={nb.error} retry={nb.actions.refresh} signOut={session?.signOut} />;
  if (nb.status === 'loading' || !an) return <Splash />;

  const { page, id } = route;
  const tab = ['', 'etagere', 'duo', 'essayer'].includes(page);
  const wishlist = new URLSearchParams(location.search).get('liste') === '1';
  let screen;
  switch (page) {
    case 'etagere': screen = <Shelf ctx={ctx} />; break;
    case 'duo': screen = <Duo ctx={ctx} />; break;
    case 'essayer': screen = <Try ctx={ctx} />; break;
    case 'profil': screen = <Profile ctx={ctx} session={session} />; break;
    case 'inviter': screen = nb.notebook.code ? <><TopBar fallback="/" /><div className="page-pad"><Invite notebook={nb.notebook} members={nb.members} me={me} refresh={nb.actions.refresh} /></div></> : <Shelf ctx={ctx} />; break;
    case 'photo': screen = <Capture wishlist={wishlist} onRead={(fiche, url) => setPrefill(fromFiche(fiche, url))} />; break;
    case 'fiche': {
      const coffee = id && coffeeById(id);
      screen = id && !coffee ? <NotFound /> : <CoffeeForm key={id || 'new'} ctx={ctx} coffee={coffee} prefill={id ? null : prefill} wishlistDefault={wishlist} onDone={() => setPrefill(null)} />;
      break;
    }
    case 'cafe': {
      const coffee = coffeeById(id);
      screen = coffee ? <Coffee ctx={ctx} coffee={coffee} /> : <NotFound />;
      break;
    }
    case 'noter': {
      if (id) {
        const cup = data.cups.find((c) => c.id === id);
        const d = edit?.cupId === id ? edit : cup ? draftFromCup(cup) : null;
        const coffee = d && coffeeById(d.coffeeId);
        screen = coffee ? <Detail ctx={ctx} coffee={coffee} draft={d} updateDraft={(p) => setEdit({ ...d, ...p })}
          onDelete={async (cupId) => { try { await nb.actions.deleteCup(cupId); toast('Tasse supprimée.'); return true; } catch (e) { toast(explain(e), 'error'); return false; } }} /> : <NotFound />;
      } else {
        screen = active ? <Detail ctx={ctx} coffee={active} draft={draft} updateDraft={updateDraft} /> : <Today ctx={ctx} coffee={null} />;
      }
      break;
    }
    default: screen = <Today key={(active?.id || '') + noter + (activeDay || '')} ctx={ctx} coffee={active} />;
  }

  return (
    <div className={'app' + (tab ? ' with-tabs' : '')}>
      {nb.stale && nb.error && <p className="offline" role="status">Hors connexion : tu vois la dernière version du carnet.</p>}
      <main className={tab ? 'page' : 'sub'}>{screen}</main>
      {tab && <TabBar />}
    </div>
  );
}

