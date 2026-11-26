export interface ChoiceOption<T> {
  readonly value: T;
  readonly label: string;
  /** Optional secondary text shown under the label in pickers. */
  readonly description?: string;
  /** Language of the label when it differs from the page (e.g. "Español" in an English UI). */
  readonly lang?: string;
}
