import { DestroyRef, inject, Service, signal } from '@angular/core';
import { buildTimeline, Song, Timeline, TimelineMeasure } from '@band-charts/music-theory';
import { compingHits, rhythmComping } from './comping';
import { Instrument, Synth, Voice } from './synth';
import { guitarVoicing, voiceChord } from './voicing';

export type PlayerStatus = 'stopped' | 'counting-in' | 'playing';

export interface PlaybackPosition {
  readonly sectionIndex: number;
  readonly measureIndex: number;
  /** Zero-based beat inside the measure. */
  readonly beat: number;
  /** Arrangement step being played, when playing the whole song. */
  readonly arrangementIndex?: number;
  /** 1-based pass of a repeated arrangement step. */
  readonly pass: number;
}

export interface PlayOptions {
  /** Play only this section (rehearsal loop) instead of the whole song. */
  readonly sectionIndex?: number;
}

interface ScheduledNote {
  /** Absolute beat from the start of the run. */
  readonly beat: number;
  readonly length: number;
  readonly midi: number;
  readonly voice: Voice;
  readonly velocity: number;
  /** Extra delay in seconds (guitar strum). */
  readonly delay: number;
}

interface PendingCue {
  readonly time: number;
  readonly position?: PlaybackPosition;
  readonly pulse: number;
}

const LOOKAHEAD_SECONDS = 0.12;
const TICK_MS = 25;

/**
 * Plays a song chart with a simple accompaniment, or runs a standalone
 * metronome. Uses a look-ahead scheduler, so tempo changes apply live.
 */
@Service()
export class ChartPlayer {
  readonly status = signal<PlayerStatus>('stopped');
  readonly position = signal<PlaybackPosition | undefined>(undefined);
  /** Increments on every beat; drives the metronome pulse in the UI. */
  readonly pulse = signal(0);
  /** Beat inside the current measure, for the metronome dots. */
  readonly beatInMeasure = signal(0);
  readonly bpm = signal(96);
  readonly metronome = signal(true);
  readonly countIn = signal(true);
  readonly loop = signal(false);
  readonly volume = signal(0.8);
  readonly instrument = signal<Instrument>('piano');
  /** True while only the metronome is running (no song). */
  readonly metronomeOnly = signal(false);

  private synth?: Synth;
  private timer?: ReturnType<typeof setInterval>;
  private frame?: number;
  private notes: ScheduledNote[] = [];
  private timeline?: Timeline;
  private nextNote = 0;
  private beat = 0;
  private beatTime = 0;
  private countInBeats = 0;
  private metronomeBeats = 4;
  private cues: PendingCue[] = [];

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  async play(song: Song, options: PlayOptions = {}): Promise<void> {
    await this.stop();
    const timeline = buildTimeline(song, options.sectionIndex);
    if (timeline.totalBeats === 0) return;
    this.timeline = timeline;
    this.notes = scheduleNotes(timeline, this.instrument());
    this.metronomeOnly.set(false);
    this.countInBeats = this.countIn() ? (timeline.measures[0]?.beats ?? 4) : 0;
    await this.start();
  }

  /** Switches the accompaniment instrument, live if something is playing. */
  setInstrument(instrument: Instrument): void {
    this.instrument.set(instrument);
    if (!this.timeline) return;
    this.notes = scheduleNotes(this.timeline, instrument);
    const from = Math.max(this.beat, 0);
    this.nextNote = this.notes.findIndex((note) => note.beat >= from);
    if (this.nextNote < 0) this.nextNote = this.notes.length;
  }

  async startMetronome(beatsPerMeasure: number): Promise<void> {
    await this.stop();
    this.timeline = undefined;
    this.notes = [];
    this.metronomeBeats = beatsPerMeasure;
    this.metronomeOnly.set(true);
    this.countInBeats = 0;
    await this.start();
  }

  async stop(): Promise<void> {
    if (this.timer !== undefined) clearInterval(this.timer);
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    this.timer = undefined;
    this.frame = undefined;
    this.cues = [];
    this.status.set('stopped');
    this.position.set(undefined);
    this.metronomeOnly.set(false);
    const synth = this.synth;
    this.synth = undefined;
    if (synth) await synth.close();
  }

  private async start(): Promise<void> {
    // Created on a user gesture (the play button), as browsers require.
    this.synth = new Synth(this.volume());
    await this.synth.resume();
    this.beat = -this.countInBeats;
    this.nextNote = 0;
    this.beatTime = this.synth.now + 0.08;
    this.status.set(this.countInBeats > 0 ? 'counting-in' : 'playing');
    this.timer = setInterval(() => this.schedule(), TICK_MS);
    this.schedule();
    this.frame = requestAnimationFrame(() => this.flushCues());
  }

  private get secondsPerBeat(): number {
    return 60 / Math.max(30, Math.min(300, this.bpm()));
  }

  private schedule(): void {
    const synth = this.synth;
    if (!synth) return;

    while (this.beatTime < synth.now + LOOKAHEAD_SECONDS) {
      const timeline = this.timeline;
      if (timeline && this.beat >= timeline.totalBeats) {
        if (!this.loop()) {
          this.cues.push({ time: this.beatTime, pulse: this.pulse(), position: undefined });
          clearInterval(this.timer);
          this.timer = undefined;
          setTimeout(() => this.stop(), Math.max(0, (this.beatTime - synth.now) * 1000) + 300);
          return;
        }
        this.beat = 0;
        this.nextNote = 0;
      }

      const measure = timeline ? measureAt(timeline, this.beat) : undefined;
      const beatInMeasure = measure ? this.beat - measure.startBeat : mod(this.beat, this.metronomeBeats);
      const counting = this.beat < 0;

      if (this.metronome() || counting || !timeline) {
        synth.click(this.beatTime, counting ? this.beat === -this.countInBeats : beatInMeasure === 0);
      }

      const spb = this.secondsPerBeat;
      while (this.nextNote < this.notes.length && this.notes[this.nextNote].beat < this.beat + 1) {
        const note = this.notes[this.nextNote++];
        if (note.beat < this.beat) continue;
        synth.note(note.midi, this.beatTime + (note.beat - this.beat) * spb + note.delay, note.length * spb, note.voice, note.velocity);
      }

      this.cues.push({
        time: this.beatTime,
        pulse: this.beat,
        position:
          measure && !counting
            ? { sectionIndex: measure.sectionIndex, measureIndex: measure.measureIndex, beat: beatInMeasure, arrangementIndex: measure.arrangementIndex, pass: measure.pass }
            : undefined,
      });

      this.beat++;
      this.beatTime += spb;
    }
  }

  /** Moves UI state forward in sync with what is actually sounding. */
  private flushCues(): void {
    const synth = this.synth;
    if (!synth) return;
    const now = synth.now;
    while (this.cues.length > 0 && this.cues[0].time <= now) {
      const cue = this.cues.shift() as PendingCue;
      this.pulse.update((value) => value + 1);
      this.position.set(cue.position);
      this.beatInMeasure.set(cue.position?.beat ?? mod(cue.pulse, this.metronomeBeats));
      if (cue.pulse >= 0 && this.status() === 'counting-in') this.status.set('playing');
    }
    this.frame = requestAnimationFrame(() => this.flushCues());
  }
}

function mod(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

function measureAt(timeline: Timeline, beat: number): TimelineMeasure | undefined {
  if (beat < 0) return undefined;
  return timeline.measures.find((m) => beat >= m.startBeat && beat < m.startBeat + m.beats);
}

const STRUM_SECONDS = 0.014;

/** Turns comping hits into notes for the chosen instrument. */
function scheduleNotes(timeline: Timeline, instrument: Instrument): ScheduledNote[] {
  const notes: ScheduledNote[] = [];
  const push = (beat: number, length: number, midi: number, voice: Voice, velocity: number, delay = 0) =>
    notes.push({ beat, length, midi, voice, velocity, delay });

  for (const event of timeline.events) {
    if (!event.chord) continue;
    const voicing = voiceChord(event.chord);
    const strings = guitarVoicing(voicing);

    const beatInMeasure = event.startBeat - event.measureStartBeat;
    const hits = event.rhythm ? rhythmComping(event.rhythm, event.beats, beatInMeasure) : compingHits(event.comping, event.beats, beatInMeasure);
    for (const hit of hits) {
      if (hit.at >= event.beats) continue;
      const beat = event.startBeat + hit.at;
      const length = Math.min(hit.length, event.beats - hit.at);

      switch (instrument) {
        case 'bass':
          if (hit.part === 'bass') push(beat, length, voicing.bass + hit.interval, 'bass', Math.min(1, hit.velocity * 1.15));
          break;
        case 'piano':
          if (hit.part === 'bass') push(beat, length, voicing.bass + 12 + hit.interval, 'piano', hit.velocity * 0.8);
          else if (hit.part === 'chord') for (const midi of voicing.notes) push(beat, length, midi, 'piano', hit.velocity);
          else push(beat, length, arpeggioNote(voicing.notes, hit.tone), 'piano', hit.velocity);
          break;
        case 'guitar':
          if (hit.part === 'bass') push(beat, length, strings[0] + hit.interval, 'guitar', hit.velocity * 0.8);
          else if (hit.part === 'chord') {
            // An up-strum hits the high strings first.
            const up = hit.direction === 'up';
            strings.forEach((midi, index) => push(beat, length, midi, 'guitar', hit.velocity, (up ? strings.length - 1 - index : index) * STRUM_SECONDS));
          }
          else push(beat, length, arpeggioNote(strings, hit.tone), 'guitar', hit.velocity);
          break;
      }
    }
  }

  return notes.sort((a, b) => a.beat - b.beat);
}

function arpeggioNote(notes: readonly number[], tone: number): number {
  const octave = Math.floor(tone / notes.length) % 2;
  return notes[tone % notes.length] + octave * 12;
}