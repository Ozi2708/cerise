import { useEffect, useRef, useState } from 'react';
import { Button, Icon, Segmented } from './ui.jsx';
import { SIMPLE_VERDICTS, STRENGTHS, TEMPS, VERDICT_WORDS, settingsSummary } from '../model.js';

const buzz = (ms) => { try { navigator.vibrate?.(ms); } catch { /* pas de vibreur */ } };

/**
 * Réglage au toucher : − et +. Aucun geste ne capte le doigt, la page défile toujours.
 * Un appui long sur − ou + fait défiler les valeurs.
 */
export function Stepper({ label, value, min, max, step = 1, onChange, words, unit, format }) {
  const display = format ? format(value)
    : words ? words[Math.min(words.length - 1, Math.max(0, Math.round((value - min) / step)))]
      : `${value}${unit ? ' ' + unit : ''}`;
  const latest = useRef(value);
  latest.current = value;
  const timer = useRef(null);
  const repeated = useRef(false);
  const stop = () => { clearTimeout(timer.current); clearInterval(timer.current); timer.current = null; };
  useEffect(() => stop, []);

  const change = (dir) => {
    const next = Math.min(max, Math.max(min, latest.current + dir * step));
    if (next === latest.current) return false;
    latest.current = next;
    onChange(next);
    buzz(6);
    return true;
  };
  // Un tap = un cran (au relâché : si le doigt part en défilement, rien ne change). Un appui tenu répète.
  const press = (dir) => ({
    onClick: () => { if (repeated.current) { repeated.current = false; return; } change(dir); },
    onPointerDown: () => {
      stop();
      repeated.current = false;
      timer.current = setTimeout(() => {
        repeated.current = true;
        if (change(dir)) timer.current = setInterval(() => { if (!change(dir)) stop(); }, 90);
      }, 450);
    },
    onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop,
    onContextMenu: (e) => e.preventDefault(),
  });

  return (
    <div className="stepper" role="group" aria-label={label}>
      <div className="stepper-text">
        <span className="stepper-label">{label}</span>
        <span className="stepper-value" aria-live="polite">{display}</span>
      </div>
      <button type="button" className="stepper-btn" aria-label={`${label} : moins`} disabled={value <= min} {...press(-1)}><Icon name="minus" /></button>
      <button type="button" className="stepper-btn" aria-label={`${label} : plus`} disabled={value >= max} {...press(1)}><Icon name="plus" /></button>
    </div>
  );
}

/**
 * L'avis sur la tasse. Simple : cinq mots. Expert : la note de 1 à 9 avec − et +.
 * Les deux écrivent sur la même échelle de 1 à 9.
 */
export function VerdictPicker({ level, value, onChange, label }) {
  if (level === 'expert') {
    return (
      <div className="card tight-card">
        <Stepper label={label} min={1} max={9} value={value} onChange={onChange}
          format={(v) => `${v} sur 9 · ${VERDICT_WORDS[v - 1]}`} />
      </div>
    );
  }
  return (
    <div className="choices" role="group" aria-label={label}>
      {SIMPLE_VERDICTS.map((o) => (
        <button key={o.value} type="button" className="choice" aria-pressed={value === o.value}
          onClick={() => { onChange(o.value); buzz(8); }}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Le réglage de la machine : une ligne de résumé, et le détail (− et +) quand on veut le changer.
 * La tasse repart déjà du réglage idéal du café : en mode simple, on le change rarement.
 */
export function MachineSettings({ notebook, settings, onChange, ideal, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const set = (key) => (v) => onChange({ ...settings, [key]: v });
  return (
    <section className="card" aria-label={'Réglage de la ' + notebook.machine}>
      <div className="row between">
        <span className="cr-label">Réglage de la {notebook.machine}</span>
        {ideal && <span className="chip">Réglage idéal</span>}
      </div>
      {open ? (
        <>
          <div className="steppers">
            <Stepper label="Mouture" min={1} max={notebook.grindSteps} value={Math.min(settings.grind, notebook.grindSteps)}
              onChange={set('grind')} format={(v) => `${v} sur ${notebook.grindSteps}`} />
            <Stepper label="Arôme" min={1} max={5} value={settings.strength} onChange={set('strength')} words={STRENGTHS} />
            <Stepper label="Quantité" min={15} max={240} step={5} value={settings.volume} onChange={set('volume')} unit="ml" />
          </div>
          <Segmented label="Température" options={TEMPS} value={settings.temp} onChange={set('temp')} />
          <span className="muted">Mouture : un cran à la fois, moulin en marche. L’effet arrive après 2 ou 3 cafés.</span>
        </>
      ) : (
        <p className="settings-summary">{settingsSummary(settings, notebook.grindSteps)}</p>
      )}
      <Button variant="quiet" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Replier le réglage' : 'Modifier le réglage'}
      </Button>
    </section>
  );
}
