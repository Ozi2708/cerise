import type * as React from 'react';

export type AromaFamily = 'floral' | 'fruity' | 'sour' | 'green' | 'roasted' | 'spices' | 'nutty' | 'sweet' | 'other';
export type Person = 'valentin' | 'manon';
/** Allure du verre, une par niveau d'avis : pas pour moi, bof, correct, bon, j'adore. */
export type Look = 'low' | 'meh' | 'mid' | 'good' | 'high';
/** Les cinq niveaux d'avis et leur place sur l'échelle de 1 à 9 (7 et plus = aimé). */
export interface VerdictLevel { value: 2 | 4 | 5 | 7 | 9; word: string; look: Look }

export interface CupDialProps {
  /** Verdict sur l'échelle de 1 à 9, affiché à son niveau (cinq niveaux) ; le glisser et le clavier écrivent 2, 4, 5, 7 ou 9. */
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  /** Familles d'arômes du café, en éclats dans la crème. */
  flecks?: AromaFamily[];
  /** Joue la verse à l'arrivée (par défaut). */
  pour?: boolean;
  /** Incrémenter pour rejouer la verse. */
  pourKey?: number;
  /** Onde dans la crème et rebond du mot, juste après un enregistrement. */
  celebrate?: boolean;
  /** Affichage seul : la note se choisit ailleurs (boutons), la page défile par-dessus le verre. */
  readOnly?: boolean;
  /** Neuf mots pour la note, de 1 à 9, à la place de VERDICTS. */
  words?: string[];
  size?: number;
  label?: string;
  className?: string;
}
export declare function CupDial(props: CupDialProps): React.ReactElement;

export interface CupMark { person: Person; value: number }
export interface CupProps {
  look?: Look;
  verdict?: number;
  flecks?: AromaFamily[];
  size?: number;
  /** Repères de verdict sur le bord. */
  marks?: CupMark[];
  /** Anneau de match duo, 0 à 100. */
  ring?: number;
  /** Tasse vide en pointillés : café à goûter. */
  empty?: boolean;
  heart?: boolean;
  steam?: boolean;
  pour?: boolean;
  spin?: boolean;
  label?: string;
  className?: string;
}
export declare function Cup(props: CupProps): React.ReactElement;

export interface KnobProps {
  label?: string;
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  /** Un mot par cran, du min au max. */
  words?: string[];
  unit?: string;
  showMax?: boolean;
  format?: (value: number) => string;
  size?: number;
  readOnly?: boolean;
  /** Pivot d'arrivée (par défaut). */
  intro?: boolean;
  className?: string;
}
export declare function Knob(props: KnobProps): React.ReactElement;

export interface HoldButtonProps {
  children?: React.ReactNode;
  holdingLabel?: string;
  doneLabel?: string;
  duration?: number;
  resetAfter?: number;
  onComplete?: () => void;
  className?: string;
}
export declare function HoldButton(props: HoldButtonProps): React.ReactElement;

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'quiet';
  size?: 'md' | 'lg';
  block?: boolean;
  icon?: React.ReactNode;
  href?: string;
}
export declare function Button(props: ButtonProps): React.ReactElement;

export interface SegmentedOption { label: string; value: string }
export interface SegmentedProps {
  options: Array<string | SegmentedOption>;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  label?: string;
  className?: string;
}
export declare function Segmented(props: SegmentedProps): React.ReactElement;

export interface AromaFleckProps {
  family: AromaFamily;
  children?: React.ReactNode;
  selected?: boolean;
  defaultSelected?: boolean;
  onChange?: (selected: boolean) => void;
  static?: boolean;
}
export declare function AromaFleck(props: AromaFleckProps): React.ReactElement;

/** `score` : un verdict de 1 à 9, affiché par le mot de son niveau, ou un texte déjà prêt. */
export interface PersonDotProps { person: Person; score?: number | string; compact?: boolean }
export declare function PersonDot(props: PersonDotProps): React.ReactElement;

export interface DuoSide { person: Person; items: string[] }
export interface DuoCupsProps { left: DuoSide; right: DuoSide; shared: string[]; width?: number }
export declare function DuoCups(props: DuoCupsProps): React.ReactElement;

export interface Coffee {
  roaster?: string;
  name: string;
  origin?: string;
  process?: string;
  look?: Look;
  verdict?: number;
  flecks?: AromaFamily[];
  match?: number;
  verdicts?: { valentin?: number; manon?: number };
  toTaste?: boolean;
}
export interface CoffeeTileProps { coffee: Coffee; variant?: 'grid' | 'row'; href?: string; note?: string }
export declare function CoffeeTile(props: CoffeeTileProps): React.ReactElement;

declare global {
  interface Window {
    Cerise: {
      CupDial: typeof CupDial; Cup: typeof Cup; Knob: typeof Knob; HoldButton: typeof HoldButton; Button: typeof Button;
      Segmented: typeof Segmented; AromaFleck: typeof AromaFleck; PersonDot: typeof PersonDot; DuoCups: typeof DuoCups; CoffeeTile: typeof CoffeeTile;
      /** Le mot du niveau pour chaque verdict de 1 à 9. */
      VERDICTS: string[]; LEVELS: VerdictLevel[];
    };
  }
}
