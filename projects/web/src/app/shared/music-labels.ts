import {
  BeatsPerMeasure,
  effectiveArrangement,
  formatKey,
  Key,
  METERS,
  ModeNames,
  NOTATION_SYSTEMS,
  NotationSystem,
  Song,
  songDurationSeconds,
  StyleId,
} from '@band-charts/music-theory';
import { Instrument, INSTRUMENTS } from '@band-charts/playback';
import { ChoiceOption } from '@band-charts/ui';

/**
 * Translated labels for domain ids. The music-theory and playback libraries
 * stay free of UI copy; this is the only place that names them for people.
 */

export const MODE_NAMES: ModeNames = {
  major: $localize`:@@mode.major:major`,
  minor: $localize`:@@mode.minor:minor`,
};

export const MODE_OPTIONS: ChoiceOption<Key['mode']>[] = [
  { value: 'major', label: $localize`:@@mode.option.major:Major` },
  { value: 'minor', label: $localize`:@@mode.option.minor:Minor` },
];

const STYLE_LABELS: Readonly<Record<StyleId, { name: string; description: string }>> = {
  pop: {
    name: $localize`:@@style.pop.name:Pop`,
    description: $localize`:@@style.pop.description:Diatonic triads with the classic I–V–vi–IV moves.`,
  },
  classical: {
    name: $localize`:@@style.classical.name:Classical`,
    description: $localize`:@@style.classical.description:Functional harmony: tonic → predominant → dominant → tonic.`,
  },
  blues: {
    name: $localize`:@@style.blues.name:Blues`,
    description: $localize`:@@style.blues.description:Dominant-seventh harmony over the 12-bar form.`,
  },
  jazz: {
    name: $localize`:@@style.jazz.name:Jazz`,
    description: $localize`:@@style.jazz.description:Seventh chords, ii–V–I cadences and tritone substitutions.`,
  },
  bossa: {
    name: $localize`:@@style.bossa.name:Bossa nova`,
    description: $localize`:@@style.bossa.description:Lush major sevenths, the I–II7–ii–V move and chromatic dominants.`,
  },
};

export function styleName(id: StyleId): string {
  return STYLE_LABELS[id].name;
}

export const STYLE_OPTIONS: ChoiceOption<StyleId>[] = (Object.keys(STYLE_LABELS) as StyleId[]).map((id) => ({
  value: id,
  label: STYLE_LABELS[id].name,
  description: STYLE_LABELS[id].description,
}));

const NOTATION_LABELS: Readonly<Record<NotationSystem, string>> = {
  letter: $localize`:@@notation.letter:Letters`,
  solfege: $localize`:@@notation.solfege:Solfège`,
  roman: $localize`:@@notation.roman:Roman`,
  nashville: $localize`:@@notation.nashville:Numbers`,
};

export const NOTATION_OPTIONS: ChoiceOption<NotationSystem>[] = NOTATION_SYSTEMS.map((id) => ({ value: id, label: NOTATION_LABELS[id] }));

const INSTRUMENT_LABELS: Readonly<Record<Instrument, string>> = {
  piano: $localize`:@@instrument.piano:Piano`,
  guitar: $localize`:@@instrument.guitar:Guitar`,
  bass: $localize`:@@instrument.bass:Bass`,
};

export const INSTRUMENT_OPTIONS: ChoiceOption<Instrument>[] = INSTRUMENTS.map((id) => ({ value: id, label: INSTRUMENT_LABELS[id] }));

export const METER_OPTIONS: ChoiceOption<BeatsPerMeasure>[] = METERS.map((m) => ({ value: m.beats, label: m.label }));

/** "C major" / "Do mayor", in the chosen notation and the current language. */
export function keyName(key: Key, system: NotationSystem): string {
  return formatKey(key, system, MODE_NAMES);
}

/** "Verse 1 → Chorus ×4 → Bridge": the arrangement as one line. */
export function arrangementSummary(song: Song): string {
  return effectiveArrangement(song)
    .map((entry) => {
      const name = song.sections.find((section) => section.id === entry.sectionId)?.name ?? '';
      return entry.repeat > 1 ? `${name} ×${entry.repeat}` : name;
    })
    .join(' → ');
}

/** Estimated length as m:ss, from the same timeline playback uses. */
export function formatDuration(song: Song): string {
  return formatSeconds(songDurationSeconds(song));
}

export function formatSeconds(totalSeconds: number): string {
  const seconds = Math.round(totalSeconds);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Common section names, offered as suggestions when naming a section. */
export const SECTION_NAME_SUGGESTIONS: readonly string[] = [
  $localize`:@@sectionName.intro:Intro`,
  $localize`:@@sectionName.verse:Verse`,
  $localize`:@@sectionName.preChorus:Pre-chorus`,
  $localize`:@@sectionName.chorus:Chorus`,
  $localize`:@@sectionName.bridge:Bridge`,
  $localize`:@@sectionName.solo:Solo`,
  $localize`:@@sectionName.outro:Outro`,
];

/** "1 measure" / "8 measures". */
export function measureCount(count: number): string {
  return count === 1
    ? $localize`:@@count.measure.one:${count}:COUNT: measure`
    : $localize`:@@count.measure.other:${count}:COUNT: measures`;
}
