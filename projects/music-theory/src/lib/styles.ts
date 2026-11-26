import { Mode } from './key';

export type StyleId = 'pop' | 'classical' | 'blues' | 'jazz' | 'bossa';

export type LeapKind = 'secondary-dominant' | 'tritone-sub' | 'borrowed' | 'modulation';

/** How the playback engine accompanies chords in this style. */
export type CompingPattern = 'straight' | 'arpeggio' | 'shuffle' | 'swing' | 'bossa';

/** Weighted transitions between roman-numeral tokens (see roman.ts). Weights go from 0 to 1. */
export type TransitionTable = Readonly<Record<string, readonly (readonly [token: string, weight: number])[]>>;

export interface StyleRules {
  /** Chords that usually open a phrase. */
  readonly start: readonly string[];
  readonly transitions: TransitionTable;
  /** Optional fixed form, one token per measure (e.g. the 12-bar blues). */
  readonly form?: readonly string[];
}

export interface HarmonyStyle {
  readonly id: StyleId;
  readonly leaps: readonly LeapKind[];
  readonly comping: CompingPattern;
  readonly rules: Readonly<Record<Mode, StyleRules>>;
}

const POP: HarmonyStyle = {
  id: 'pop',
  leaps: ['secondary-dominant', 'borrowed', 'modulation'],
  comping: 'straight',
  rules: {
    major: {
      start: ['I', 'vi', 'IV'],
      transitions: {
        I: [['IV', 0.9], ['V', 0.85], ['vi', 0.8], ['ii', 0.5], ['iii', 0.3]],
        ii: [['V', 0.9], ['IV', 0.4], ['vi', 0.3]],
        iii: [['vi', 0.8], ['IV', 0.7], ['ii', 0.3]],
        IV: [['V', 0.85], ['I', 0.75], ['ii', 0.4], ['vi', 0.4]],
        V: [['I', 0.9], ['vi', 0.7], ['IV', 0.5]],
        vi: [['IV', 0.9], ['ii', 0.6], ['V', 0.6], ['iii', 0.3]],
        'vii°': [['I', 0.9], ['iii', 0.4]],
      },
    },
    minor: {
      start: ['i', 'bVI', 'iv'],
      transitions: {
        i: [['bVI', 0.85], ['bVII', 0.85], ['iv', 0.8], ['bIII', 0.6], ['v', 0.5]],
        'ii°': [['V', 0.6], ['v', 0.5], ['i', 0.3]],
        bIII: [['bVI', 0.8], ['bVII', 0.7], ['iv', 0.5]],
        iv: [['bVII', 0.8], ['i', 0.7], ['v', 0.6], ['V', 0.5]],
        v: [['i', 0.8], ['bVI', 0.7], ['iv', 0.5]],
        V: [['i', 0.9], ['bVI', 0.6]],
        bVI: [['bVII', 0.9], ['bIII', 0.6], ['iv', 0.5], ['i', 0.4]],
        bVII: [['i', 0.85], ['bIII', 0.7], ['bVI', 0.5]],
      },
    },
  },
};

const CLASSICAL: HarmonyStyle = {
  id: 'classical',
  leaps: ['secondary-dominant', 'modulation'],
  comping: 'arpeggio',
  rules: {
    major: {
      start: ['I'],
      transitions: {
        I: [['IV', 0.8], ['V', 0.8], ['ii', 0.6], ['vi', 0.6]],
        ii: [['V', 0.9], ['V7', 0.85], ['vii°', 0.4]],
        iii: [['vi', 0.85], ['IV', 0.6]],
        IV: [['V', 0.85], ['I', 0.6], ['ii', 0.5], ['vii°', 0.4]],
        V: [['I', 0.95], ['vi', 0.6], ['V7', 0.5]],
        V7: [['I', 0.95], ['vi', 0.6]],
        vi: [['ii', 0.85], ['IV', 0.8], ['V', 0.4]],
        'vii°': [['I', 0.9]],
      },
    },
    minor: {
      start: ['i'],
      transitions: {
        i: [['iv', 0.8], ['V', 0.8], ['ii°', 0.6], ['bVI', 0.6]],
        'ii°': [['V', 0.9], ['V7', 0.85]],
        bIII: [['bVI', 0.8], ['iv', 0.6]],
        iv: [['V', 0.85], ['i', 0.6], ['ii°', 0.5], ['vii°7', 0.4]],
        V: [['i', 0.95], ['bVI', 0.65], ['V7', 0.5]],
        V7: [['i', 0.95], ['bVI', 0.6]],
        bVI: [['ii°', 0.7], ['iv', 0.7], ['V', 0.6]],
        bVII: [['bIII', 0.8]],
        'vii°7': [['i', 0.9]],
      },
    },
  },
};

const BLUES: HarmonyStyle = {
  id: 'blues',
  leaps: ['secondary-dominant', 'tritone-sub'],
  comping: 'shuffle',
  rules: {
    major: {
      start: ['I7'],
      form: ['I7', 'IV7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'],
      transitions: {
        I7: [['IV7', 0.85], ['I7', 0.6], ['V7', 0.5], ['VI7', 0.35], ['#iv°7', 0.3]],
        IV7: [['I7', 0.85], ['#iv°7', 0.45], ['V7', 0.4], ['IV7', 0.4]],
        '#iv°7': [['I7', 0.8]],
        V7: [['IV7', 0.8], ['I7', 0.8]],
        VI7: [['ii7', 0.6], ['II7', 0.5]],
        ii7: [['V7', 0.9]],
        II7: [['V7', 0.8]],
      },
    },
    minor: {
      start: ['i7'],
      form: ['i7', 'iv7', 'i7', 'i7', 'iv7', 'iv7', 'i7', 'i7', 'bVI7', 'V7', 'i7', 'V7'],
      transitions: {
        i7: [['iv7', 0.85], ['i7', 0.6], ['bVI7', 0.4], ['V7', 0.4]],
        iv7: [['i7', 0.85], ['bVI7', 0.4], ['V7', 0.4]],
        bVI7: [['V7', 0.9]],
        V7: [['i7', 0.9], ['iv7', 0.4]],
      },
    },
  },
};

const JAZZ: HarmonyStyle = {
  id: 'jazz',
  leaps: ['secondary-dominant', 'tritone-sub', 'borrowed', 'modulation'],
  comping: 'swing',
  rules: {
    major: {
      start: ['Imaj7', 'ii7', 'iii7'],
      transitions: {
        Imaj7: [['vi7', 0.75], ['ii7', 0.7], ['IVmaj7', 0.5], ['VI7', 0.45], ['iii7', 0.4], ['I7', 0.35]],
        I6: [['vi7', 0.6], ['ii7', 0.6]],
        I7: [['IVmaj7', 0.9]],
        ii7: [['V7', 0.95], ['bII7', 0.5]],
        iii7: [['vi7', 0.8], ['VI7', 0.6]],
        IVmaj7: [['iv7', 0.6], ['iii7', 0.6], ['bVII7', 0.5], ['V7', 0.4]],
        iv7: [['bVII7', 0.85], ['Imaj7', 0.5]],
        V7: [['Imaj7', 0.9], ['I6', 0.5], ['vi7', 0.5]],
        vi7: [['ii7', 0.9], ['II7', 0.5]],
        VI7: [['ii7', 0.9]],
        II7: [['V7', 0.8], ['ii7', 0.5]],
        bII7: [['Imaj7', 0.9]],
        bVII7: [['Imaj7', 0.85]],
      },
    },
    minor: {
      start: ['i7', 'iiø7'],
      transitions: {
        i7: [['iiø7', 0.8], ['iv7', 0.7], ['bVImaj7', 0.5], ['i6', 0.4]],
        i6: [['iiø7', 0.6], ['iv7', 0.5]],
        'iiø7': [['V7b9', 0.95], ['V7', 0.7]],
        V7b9: [['i7', 0.9], ['i6', 0.6], ['bVImaj7', 0.5]],
        V7: [['i7', 0.9]],
        iv7: [['bVII7', 0.7], ['iiø7', 0.5], ['V7b9', 0.5]],
        bVII7: [['bIIImaj7', 0.9]],
        bIIImaj7: [['bVImaj7', 0.8], ['iiø7', 0.5]],
        bVImaj7: [['iiø7', 0.8], ['V7b9', 0.5]],
      },
    },
  },
};

const BOSSA: HarmonyStyle = {
  id: 'bossa',
  leaps: ['secondary-dominant', 'tritone-sub', 'borrowed', 'modulation'],
  comping: 'bossa',
  rules: {
    major: {
      start: ['Imaj7', 'I6', 'ii7'],
      transitions: {
        Imaj7: [['II7', 0.8], ['ii7', 0.6], ['vi7', 0.55], ['I6', 0.4], ['IVmaj7', 0.35]],
        I6: [['II7', 0.6], ['ii7', 0.6], ['vi7', 0.5]],
        II7: [['ii7', 0.85], ['V7', 0.5]],
        ii7: [['V7', 0.85], ['bII7', 0.65], ['V7b9', 0.5]],
        iii7: [['VI7', 0.7], ['vi7', 0.6]],
        IVmaj7: [['iv6', 0.6], ['iii7', 0.5]],
        iv6: [['Imaj7', 0.7], ['bVII7', 0.5]],
        V7: [['Imaj7', 0.9], ['I6', 0.6]],
        V7b9: [['Imaj7', 0.9]],
        vi7: [['ii7', 0.85], ['II7', 0.4]],
        VI7: [['ii7', 0.85]],
        bII7: [['Imaj7', 0.9]],
        bVII7: [['Imaj7', 0.8]],
      },
    },
    minor: {
      start: ['i6', 'i7'],
      transitions: {
        i7: [['iv7', 0.75], ['iiø7', 0.7], ['bVImaj7', 0.5], ['i6', 0.4]],
        i6: [['iiø7', 0.7], ['iv7', 0.6]],
        iv7: [['bVII7', 0.6], ['iiø7', 0.5], ['V7b9', 0.5]],
        'iiø7': [['V7b9', 0.95]],
        V7b9: [['i7', 0.85], ['i6', 0.75]],
        bVImaj7: [['iiø7', 0.7], ['V7b9', 0.6]],
        bVII7: [['bIIImaj7', 0.85]],
        bIIImaj7: [['bVImaj7', 0.7], ['iiø7', 0.5]],
      },
    },
  },
};

export const HARMONY_STYLES: readonly HarmonyStyle[] = [POP, CLASSICAL, BLUES, JAZZ, BOSSA];

export function harmonyStyle(id: StyleId): HarmonyStyle {
  return HARMONY_STYLES.find((style) => style.id === id) ?? POP;
}

/** Every token the style uses in the given mode, in a stable order. Feeds the chord palette. */
export function styleVocabulary(style: HarmonyStyle, mode: Mode): string[] {
  const rules = style.rules[mode];
  const tokens = new Set<string>(rules.start);
  for (const [from, targets] of Object.entries(rules.transitions)) {
    tokens.add(from);
    for (const [to] of targets) tokens.add(to);
  }
  for (const token of rules.form ?? []) tokens.add(token);
  return [...tokens];
}
