import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { back, goTab, linkProps, useRoute } from '../lib/nav.js';
import { DIMS, DIM_LABELS, NAMES } from '../model.js';

// Composants du design system Cerise, chargés par src/ds/bundle.js.
export const { CupDial, Cup, Knob, HoldButton, Button, Segmented, AromaFleck, PersonDot, DuoCups, CoffeeTile, FAMILIES } = window.Cerise;

const ICONS = {
  cup: ['M6.5 5h11l-1 14a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z', 'M7 10h10'],
  shelf: ['M4 4h4v16H4zM10 8h4v12h-4zM16 6h4v14h-4z'],
  camera: ['M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z', 'circle:12:13:3'],
  duo: ['M3 6h7l-1 12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM14 6h7l-1 12a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2z'],
  compass: ['circle:12:12:10', 'm16.24 7.76-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z'],
  back: ['m15 18-6-6 6-6'],
  heart: ['M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z'],
  sliders: ['M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6'],
  share: ['M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8', 'M16 6l-4-4-4 4', 'M12 2v13'],
  link: ['M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71', 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'],
  pencil: ['M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z'],
  trash: ['M3 6h18', 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6', 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'],
  minus: ['M5 12h14'],
  plus: ['M12 5v14M5 12h14'],
  search: ['circle:11:11:8', 'm21 21-4.3-4.3'],
  copy: ['M8 8h12v12H8z', 'M4 16V4h12'],
  download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
  repeat: ['M17 2l4 4-4 4', 'M3 11v-1a4 4 0 0 1 4-4h14', 'M7 22l-4-4 4-4', 'M21 13v1a4 4 0 0 1-4 4H3'],
};

export function Icon({ name, size = 22, fill = 'none' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name].map((d) => {
        if (d.startsWith('circle:')) { const [, cx, cy, r] = d.split(':'); return <circle key={d} cx={cx} cy={cy} r={r} />; }
        return <path key={d} d={d} />;
      })}
    </svg>
  );
}

export function IconButton({ icon, label, onClick, pressed, href, tone }) {
  const cls = 'icon-btn' + (tone ? ' ' + tone : '');
  if (href) return <a className={cls} aria-label={label} {...linkProps(href)}><Icon name={icon} /></a>;
  return (
    <button type="button" className={cls} aria-label={label} aria-pressed={pressed} onClick={onClick}>
      <Icon name={icon} fill={pressed ? 'currentColor' : 'none'} />
    </button>
  );
}

/** Barre du haut des écrans secondaires : retour (qui suit l'historique) et actions. */
export function TopBar({ fallback = '/', title, children }) {
  return (
    <header className="topbar">
      <IconButton icon="back" label="Retour" onClick={() => back(fallback)} />
      {title ? <span className="topbar-title">{title}</span> : <span />}
      <div className="topbar-actions">{children}</div>
    </header>
  );
}

// ---------- Entrées en scène ----------
const seen = new Set();
/**
 * Vrai la première fois que `key` s'affiche pendant la session. Les entrées animées (verse, cascade
 * de l'étagère) ne rejouent pas à chaque retour d'une fiche, sinon elles masquent le verre qui revient.
 */
export function useFirstTime(key) {
  const ref = useRef(null);
  if (ref.current?.key !== key) ref.current = { key, first: !seen.has(key) };
  useEffect(() => { seen.add(key); }, [key]);
  return ref.current.first;
}

const TABS = [
  { path: '/', label: 'Aujourd’hui', icon: 'cup' },
  { path: '/etagere', label: 'Étagère', icon: 'shelf' },
  { path: '/photo', label: 'Photographier un paquet', icon: 'camera', fab: true },
  { path: '/duo', label: 'Duo', icon: 'duo' },
  { path: '/essayer', label: 'À essayer', icon: 'compass' },
];

export function TabBar() {
  const { path } = useRoute();
  return (
    <nav className="tabs" aria-label="Navigation principale">
      {TABS.map((t) =>
        t.fab ? (
          <a key={t.path} className="fab" aria-label={t.label} {...linkProps(t.path)}><Icon name={t.icon} size={26} /></a>
        ) : (
          <a key={t.path} href={t.path} aria-current={path === t.path ? 'page' : undefined}
            onClick={(e) => { e.preventDefault(); goTab(t.path); }}>
            {path === t.path && <span className="tab-ind" aria-hidden="true" />}
            <Icon name={t.icon} size={24} />
            {t.label}
          </a>
        ),
      )}
    </nav>
  );
}

/** Choix de la personne qui note : deux pastilles. */
export function WhoToggle({ value, onChange }) {
  return (
    <div className="who" role="group" aria-label="Qui note">
      {['valentin', 'manon'].map((p) => (
        <button key={p} type="button" aria-pressed={value === p} aria-label={'Noter pour ' + NAMES[p]} onClick={() => onChange(p)}>
          <PersonDot person={p} compact />
        </button>
      ))}
    </div>
  );
}

// ---------- Messages et confirmations ----------
const Feedback = createContext(null);
export const useFeedback = () => useContext(Feedback);

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const { path } = useRoute();
  const toast = useCallback((message, tone = 'ok') => {
    const id = Math.random();
    setToasts((t) => [...t.slice(-2), { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === 'error' ? 6000 : 3200);
  }, []);
  const confirm = useCallback((opts) => new Promise((resolve) => setDialog({ ...opts, resolve })), []);
  const close = (v) => { dialog?.resolve(v); setDialog(null); };
  // Le retour système change d'écran : la question n'a plus d'objet.
  const lastPath = useRef(path);
  useEffect(() => { if (lastPath.current !== path) { lastPath.current = path; if (dialog) close(false); } });

  return (
    <Feedback.Provider value={{ toast, confirm }}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => <div key={t.id} className={'toast ' + t.tone} role={t.tone === 'error' ? 'alert' : 'status'}>{t.message}</div>)}
      </div>
      {dialog && (
        <div className="dialog-wrap" onClick={() => close(false)}>
          <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" onClick={(e) => e.stopPropagation()}>
            <h2 id="dlg-title" className="title">{dialog.title}</h2>
            {dialog.body && <p>{dialog.body}</p>}
            <div className="row end">
              <Button variant="ghost" onClick={() => close(false)}>{dialog.cancelLabel || 'Annuler'}</Button>
              <Button className={dialog.danger ? 'danger' : ''} onClick={() => close(true)}>{dialog.confirmLabel || 'Confirmer'}</Button>
            </div>
          </div>
        </div>
      )}
    </Feedback.Provider>
  );
}

/** Radar des intensités préférées de chacun. */
export function Radar({ series, size = 300 }) {
  const cx = size / 2, cy = size / 2 + 6, R = size / 2 - 46;
  const pt = (i, v) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / DIMS.length;
    const r = (R * (v - 1)) / 4;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  const ring = (v) => DIMS.map((_, i) => pt(i, v).join(',')).join(' ');
  const label = series.map((s) => `${NAMES[s.person]} : ` + DIMS.map((d) => `${DIM_LABELS[d].toLowerCase()} ${s.values[d] ? s.values[d].toFixed(1) : 'inconnue'}`).join(', ')).join('. ');
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" style={{ maxWidth: size }} role="img" aria-label={label}>
      {[2, 3, 4, 5].map((v) => <polygon key={v} points={ring(v)} fill="none" stroke="var(--line)" strokeWidth="1" />)}
      {DIMS.map((d, i) => {
        const [x, y] = pt(i, 5.9);
        const [ex, ey] = pt(i, 5);
        return (
          <g key={d}>
            <line x1={cx} y1={cy} x2={ex} y2={ey} stroke="var(--line)" />
            <text x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="12" fontWeight="600" fill="var(--milk-muted)" fontFamily="var(--font-sans)">{DIM_LABELS[d]}</text>
          </g>
        );
      })}
      {series.map((s) => (
        <polygon key={s.person} points={DIMS.map((d, i) => pt(i, s.values[d] ?? 1).join(',')).join(' ')}
          fill={`var(--${s.person})`} fillOpacity="0.16" stroke={`var(--${s.person})`} strokeWidth="2.5" strokeLinejoin="round" />
      ))}
    </svg>
  );
}

export function Empty({ title, children, actions }) {
  return (
    <section className="empty">
      <Cup size={120} empty label="Tasse vide" />
      <h1 className="title">{title}</h1>
      {children && <p className="muted">{children}</p>}
      {actions && <div className="stack narrow">{actions}</div>}
    </section>
  );
}

export function Splash({ text = 'Cerise chauffe la machine…' }) {
  return (
    <div className="splash" role="status">
      <Cup size={150} pour label="Une tasse se remplit" />
      <span className="muted">{text}</span>
    </div>
  );
}
