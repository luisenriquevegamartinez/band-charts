import { Chord } from '@band-charts/music-theory';

/** Payloads carried by draggable items in the editor (CDK cdkDragData). */
export type DragData =
  | { readonly kind: 'chord'; readonly chord: Chord }
  | { readonly kind: 'slot'; readonly sectionId: string; readonly measureIndex: number; readonly slotIndex: number }
  | { readonly kind: 'measure'; readonly sectionId: string; readonly measureIndex: number };

/** Identifies a measure's chord drop zone. */
export interface SlotListData {
  readonly sectionId: string;
  readonly measureIndex: number;
}
