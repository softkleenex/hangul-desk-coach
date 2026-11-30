// HangulDeskCoachState
// Owns: currentLetterIndex, shownStrokeCount, completed[], allDone — the sole
//   source of truth for lesson progress (index 0 = ㄱ ... 7 = ㅇ).
// Expects: a strokeCounts array (one entry per letter) passed to the constructor.
// Must not: touch the scene, create components, or know about UI. Plain class,
//   not a @component; callers read state and render it themselves.

export interface WrittenResult {
  markedIndex: number;
  moved: boolean;
  allDone: boolean;
}

export class HangulDeskCoachState {
  private readonly counts: number[];
  private index = 0;
  private shown = 0;
  private done: boolean[];
  private finished = false;

  constructor(strokeCounts: number[]) {
    this.counts = (strokeCounts || []).slice();
    this.done = this.counts.map(() => false);
  }

  get letterCount(): number {
    return this.counts.length;
  }

  get currentLetterIndex(): number {
    return this.index;
  }

  get shownStrokeCount(): number {
    return this.shown;
  }

  get strokeCount(): number {
    return this.counts[this.index] ?? 0;
  }

  get completed(): boolean[] {
    return this.done.slice();
  }

  get allDone(): boolean {
    return this.finished;
  }

  isLetterFullyShown(): boolean {
    return this.shown === this.strokeCount;
  }

  select(index: number): boolean {
    if (!Number.isInteger(index) || index < 0 || index >= this.counts.length) {
      return false;
    }
    this.index = index;
    this.shown = 0;
    return true;
  }

  advanceStroke(): boolean {
    if (this.shown >= this.strokeCount) return false;
    this.shown++;
    return true;
  }

  resetStrokes(): void {
    this.shown = 0;
  }

  markWrittenAndAdvance(): WrittenResult | null {
    if (this.counts.length === 0 || !this.isLetterFullyShown()) return null;
    const i = this.index;
    const last = this.counts.length - 1;
    this.done[i] = true;
    if (!this.finished && this.done.every((d) => d)) this.finished = true;

    let moved = false;
    if (i < last) {
      let j = i + 1;
      for (let k = i + 1; k <= last; k++) {
        if (!this.done[k]) {
          j = k;
          break;
        }
      }
      this.select(j);
      moved = true;
    }
    return { markedIndex: i, moved, allDone: this.finished };
  }
}
