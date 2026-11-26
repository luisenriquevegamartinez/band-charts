import { Component, computed, input, output } from '@angular/core';
import { Toolbar, ToolbarWidget } from '@angular/aria/toolbar';
import {
  Chord,
  ChordSuggestion,
  formatChord,
  harmonyStyle,
  Key,
  keysEqual,
  NotationSystem,
  romanToChord,
  Section,
  styleVocabulary,
} from '@band-charts/music-theory';
import { Button, Icon } from '@band-charts/ui';
import { keyName, styleName } from '../../shared/music-labels';
import { ChordChip, ChordChips } from './chord-chips';

/** Suggested next chords plus the full palette of the section's style. */
@Component({
  selector: 'bc-harmony-panel',
  imports: [ChordChips, Toolbar, ToolbarWidget, Button, Icon],
  template: `
    <section aria-labelledby="suggestions-heading" class="block">
      <h2 id="suggestions-heading" class="heading">
        <ui-icon name="sparkle" />
        <ng-container i18n="@@harmony.next">Next chord</ng-container>
      </h2>
      <p class="hint" i18n="@@harmony.hint">{{ styleName() }} rules in {{ keyName() }}. Tap to place, or drag onto a measure.</p>
      <bc-chord-chips
        [label]="labels.suggested"
        [chips]="suggestionChips()"
        [key]="section().key"
        [notation]="notation()"
        [connectedTo]="dropTargets()"
        [emptyText]="labels.noSuggestions"
        (pick)="place.emit($event)"
      />
      @if (modulations().length > 0) {
        <div ngToolbar class="modulations" aria-label="Start a new section in another key" i18n-aria-label="@@harmony.modulations">
          @for (key of modulations(); track key.tonic + key.mode) {
            <button ngToolbarWidget uiButton small type="button" (click)="modulate.emit(key)">
              <ui-icon name="plus" />
              <ng-container i18n="@@harmony.sectionIn">Section in {{ formatKey(key) }}</ng-container>
            </button>
          }
        </div>
      }
    </section>

    <section aria-labelledby="palette-heading" class="block">
      <h2 id="palette-heading" class="heading">
        <ui-icon name="music" />
        <ng-container i18n="@@harmony.palette">{{ styleName() }} palette</ng-container>
      </h2>
      <bc-chord-chips
        [label]="labels.palette"
        [chips]="paletteChips()"
        [key]="section().key"
        [notation]="notation()"
        [connectedTo]="dropTargets()"
        (pick)="place.emit($event)"
      />
    </section>
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--ui-space-6);
    }
    .block {
      display: grid;
      gap: var(--ui-space-3);
    }
    .heading {
      display: flex;
      align-items: center;
      gap: var(--ui-space-2);
      font-size: 1.0625rem;
    }
    .hint {
      margin: 0;
      color: var(--ui-muted);
      font-size: 0.875rem;
    }
    .modulations {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ui-space-2);
    }
  `,
})
export class HarmonyPanel {
  readonly section = input.required<Section>();
  readonly suggestions = input.required<readonly ChordSuggestion[]>();
  readonly notation = input.required<NotationSystem>();
  readonly dropTargets = input<string[]>([]);

  readonly place = output<Chord>();
  readonly modulate = output<Key>();

  protected readonly styleName = computed(() => styleName(this.section().style));
  protected readonly labels = {
    suggested: $localize`:@@harmony.suggestedLabel:Suggested next chords`,
    noSuggestions: $localize`:@@harmony.noSuggestions:No suggestions for this spot.`,
    palette: $localize`:@@harmony.paletteLabel:Chords of this style`,
  };
  protected readonly keyName = computed(() => this.formatKey(this.section().key));

  protected readonly suggestionChips = computed<ChordChip[]>(() =>
    this.suggestions().map((suggestion) => this.toChip(suggestion)),
  );

  protected readonly paletteChips = computed<ChordChip[]>(() => {
    const { key, style } = this.section();
    return styleVocabulary(harmonyStyle(style), key.mode).map((token) => {
      const chord = romanToChord(token, key);
      return { chord, caption: this.functionCaption(chord) };
    });
  });

  /** Distinct keys reachable from the modulation suggestions. */
  protected readonly modulations = computed(() => {
    const keys: Key[] = [];
    for (const suggestion of this.suggestions()) {
      const target = suggestion.targetKey;
      if (suggestion.kind === 'borrowed' || !target) continue;
      if (!keys.some((key) => keysEqual(key, target))) keys.push(target);
    }
    return keys;
  });

  protected formatKey(key: Key): string {
    return keyName(key, this.notation());
  }

  private label(chord: Chord, system: NotationSystem = 'letter'): string {
    return formatChord(chord, this.section().key, system);
  }

  /** Roman-numeral function as a learning aid, unless the chart already shows numerals. */
  private functionCaption(chord: Chord): string | undefined {
    const notation = this.notation();
    return notation === 'roman' || notation === 'nashville' ? undefined : this.label(chord, 'roman');
  }

  private toChip(suggestion: ChordSuggestion): ChordChip {
    const related = suggestion.related ? this.label(suggestion.related, this.notation()) : '';
    switch (suggestion.kind) {
      case 'form':
        return {
          chord: suggestion.chord,
          caption: $localize`:@@harmony.caption.form:form`,
          description: $localize`:@@harmony.desc.form:next chord of the 12-bar form`,
          emphasis: true,
        };
      case 'secondary-dominant':
        return {
          chord: suggestion.chord,
          caption: `→ ${related}`,
          description: suggestion.targetKey
            ? $localize`:@@harmony.desc.secondaryModulates:secondary dominant, leads to ${related}:CHORD: or modulates to ${this.formatKey(suggestion.targetKey)}:KEY:`
            : $localize`:@@harmony.desc.secondary:secondary dominant, leads to ${related}:CHORD:`,
        };
      case 'tritone-sub':
        return {
          chord: suggestion.chord,
          caption: $localize`:@@harmony.caption.sub:sub ${related}:CHORD:`,
          description: $localize`:@@harmony.desc.sub:tritone substitute for ${related}:CHORD:`,
        };
      case 'borrowed':
        return {
          chord: suggestion.chord,
          caption: $localize`:@@harmony.caption.borrowed:borrowed`,
          description: $localize`:@@harmony.desc.borrowed:borrowed from the parallel key`,
        };
      case 'modulation':
        return {
          chord: suggestion.chord,
          caption: `→ ${this.formatKey(suggestion.targetKey as Key)}`,
          description: $localize`:@@harmony.desc.pivot:pivot that modulates to ${this.formatKey(suggestion.targetKey as Key)}:KEY:`,
        };
      default:
        return { chord: suggestion.chord, caption: this.functionCaption(suggestion.chord), emphasis: suggestion.weight >= 0.85 };
    }
  }
}
