import { Component, computed, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import {
  lucideArrowDown,
  lucideArrowLeft,
  lucideArrowRight,
  lucideArrowUp,
  lucideCheck,
  lucideChevronDown,
  lucideCopy,
  lucideDownload,
  lucideEraser,
  lucideGripVertical,
  lucideListMusic,
  lucideMetronome,
  lucideMinus,
  lucideMoon,
  lucideMusic,
  lucidePalette,
  lucidePencil,
  lucidePlay,
  lucidePlus,
  lucideRepeat,
  lucideSearch,
  lucideSettings,
  lucideSparkles,
  lucideSplit,
  lucideSquare,
  lucideSun,
  lucideTextCursorInput,
  lucideTrash2,
  lucideUpload,
  lucideX,
} from '@ng-icons/lucide';

/**
 * App-level icon names mapped to the Lucide set (via ng-icons). Consumers use
 * these names, so swapping the icon set only touches this file.
 */
const ICONS = {
  play: lucidePlay,
  stop: lucideSquare,
  plus: lucidePlus,
  minus: lucideMinus,
  trash: lucideTrash2,
  copy: lucideCopy,
  close: lucideX,
  check: lucideCheck,
  'chevron-down': lucideChevronDown,
  'arrow-left': lucideArrowLeft,
  'arrow-right': lucideArrowRight,
  'arrow-up': lucideArrowUp,
  'arrow-down': lucideArrowDown,
  drag: lucideGripVertical,
  metronome: lucideMetronome,
  loop: lucideRepeat,
  settings: lucideSettings,
  music: lucideMusic,
  library: lucideListMusic,
  upload: lucideUpload,
  download: lucideDownload,
  edit: lucidePencil,
  split: lucideSplit,
  text: lucideTextCursorInput,
  sparkle: lucideSparkles,
  search: lucideSearch,
  sun: lucideSun,
  moon: lucideMoon,
  palette: lucidePalette,
  clear: lucideEraser,
} as const;

export type IconName = keyof typeof ICONS;

/** Decorative icon: hidden from assistive tech. The hosting control provides the accessible name. */
@Component({
  selector: 'ui-icon',
  imports: [NgIcon],
  template: `<ng-icon [svg]="svg()" size="100%" aria-hidden="true" />`,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
      inline-size: 1.25em;
      block-size: 1.25em;
    }
  `,
  host: { 'aria-hidden': 'true' },
})
export class Icon {
  readonly name = input.required<IconName>();
  protected readonly svg = computed(() => ICONS[this.name()]);
}
