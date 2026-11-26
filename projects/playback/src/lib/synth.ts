import { midiToFrequency } from './voicing';

export type Instrument = 'piano' | 'guitar' | 'bass';

/** Instrument ids; labels live in the UI layer. */
export const INSTRUMENTS: readonly Instrument[] = ['piano', 'guitar', 'bass'];

export type Voice = 'piano' | 'guitar' | 'bass' | 'click' | 'accent';

interface VoiceSettings {
  readonly waves: readonly OscillatorType[];
  readonly gain: number;
  readonly attack: number;
  /** Time to fall from the peak to the sustain level. */
  readonly decay: number;
  /** Sustain as a fraction of the peak (0 = percussive). */
  readonly sustain: number;
  readonly release: number;
  readonly cutoff: number;
  /** Filter cutoff at the attack, decaying to `cutoff` (pluck brightness). */
  readonly cutoffPeak?: number;
}

const VOICES: Readonly<Record<Voice, VoiceSettings>> = {
  piano: { waves: ['triangle', 'sine'], gain: 0.1, attack: 0.005, decay: 0.9, sustain: 0.25, release: 0.3, cutoff: 2400 },
  guitar: { waves: ['sawtooth'], gain: 0.07, attack: 0.003, decay: 0.45, sustain: 0.15, release: 0.15, cutoff: 1400, cutoffPeak: 4200 },
  bass: { waves: ['sawtooth', 'sine'], gain: 0.13, attack: 0.008, decay: 0.3, sustain: 0.6, release: 0.1, cutoff: 650 },
  click: { waves: ['square'], gain: 0.05, attack: 0.001, decay: 0.02, sustain: 0, release: 0.02, cutoff: 4000 },
  accent: { waves: ['square'], gain: 0.08, attack: 0.001, decay: 0.03, sustain: 0, release: 0.02, cutoff: 6000 },
};

/** Minimal subtractive synth on the Web Audio API. One instance per playback run. */
export class Synth {
  readonly context: AudioContext;
  private readonly master: GainNode;

  constructor(volume = 0.8) {
    this.context = new AudioContext({ latencyHint: 'interactive' });
    this.master = this.context.createGain();
    this.master.gain.value = volume;
    this.master.connect(this.context.destination);
  }

  get now(): number {
    return this.context.currentTime;
  }

  resume(): Promise<void> {
    return this.context.resume();
  }

  note(midi: number, start: number, duration: number, voice: Voice, velocity = 1): void {
    const settings = VOICES[voice];
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    const end = start + Math.max(duration, settings.attack);
    const peak = (settings.gain * velocity) / settings.waves.length;
    const sustain = Math.max(peak * settings.sustain, 0.0001);

    filter.type = 'lowpass';
    if (settings.cutoffPeak) {
      filter.frequency.setValueAtTime(settings.cutoffPeak, start);
      filter.frequency.exponentialRampToValueAtTime(settings.cutoff, start + settings.decay);
    } else {
      filter.frequency.value = settings.cutoff;
    }

    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(peak, start + settings.attack);
    envelope.gain.exponentialRampToValueAtTime(sustain, Math.min(end, start + settings.attack + settings.decay));
    envelope.gain.setValueAtTime(sustain, end);
    envelope.gain.exponentialRampToValueAtTime(0.0001, end + settings.release);

    filter.connect(envelope).connect(this.master);
    const stopAt = end + settings.release + 0.05;
    for (const wave of settings.waves) {
      const oscillator = this.context.createOscillator();
      oscillator.type = wave;
      oscillator.frequency.value = midiToFrequency(midi);
      oscillator.connect(filter);
      oscillator.start(start);
      oscillator.stop(stopAt);
    }
  }

  click(start: number, accent: boolean): void {
    this.note(accent ? 96 : 84, start, 0.02, accent ? 'accent' : 'click');
  }

  close(): Promise<void> {
    return this.context.close();
  }
}
