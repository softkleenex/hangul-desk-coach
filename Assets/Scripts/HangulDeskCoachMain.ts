/**
 * HangulDeskCoachMain.ts — entry @component on HangulDeskCoachRoot.
 * Owns: orchestration only. Wires UI events to State, drives the StrokeRenderer and Audio, pushes state to the UI.
 * Expects (@inputs wired by bootstrap): strokeRenderer (on LetterBox), audio, the 4 UI modules, strokeDataAsset.
 * Must not: create Text/UIKit components, hold letter state outside HangulDeskCoachState, or call siblings in onAwake.
 *
 * LEAF API: nextStroke(), replay(), selectLetter(indexOrChar), iWroteIt().
 * LEAF readable: currentLetterIndex, currentLetterChar, shownStrokeCount, strokeCount, isAnimating,
 *                completed, allDone, chimePlayCount, lastAction.
 */
import { HangulDeskCoachState } from "./HangulDeskCoachState";
import { HangulLetter, loadStrokeData, formatSoundHint } from "./HangulDeskCoachStrokeData";
import { HangulDeskCoachStrokeRenderer } from "./HangulDeskCoachStrokeRenderer";
import { HangulDeskCoachAudioController } from "./HangulDeskCoachAudioController";
import { STROKE_NUMBER_OFFSET_CM, STROKE_NUMBER_POOL, Y_LAYERS } from "./HangulDeskCoachSceneContracts";
import { HangulDeskCoachControlRowUI } from "./HangulDeskCoachControlRowUI";
import { HangulDeskCoachLetterPickerUI } from "./HangulDeskCoachLetterPickerUI";
import { HangulDeskCoachSheetLabelsUI } from "./HangulDeskCoachSheetLabelsUI";
import { HangulDeskCoachCompletionUI } from "./HangulDeskCoachCompletionUI";

@component
export class HangulDeskCoachMain extends BaseScriptComponent {
    // Inspector toggle (Hard Rule 6.7): wireframe every collider in the experience. Preview restart to apply.
    @input
    debugColliders: boolean = false;

    // Imported Assets/Data/hangul_strokes.json. Falls back to requireAsset on the same file if unwired.
    @input
    @allowUndefined
    strokeDataAsset: JsonAsset;

    @input
    strokeRenderer: HangulDeskCoachStrokeRenderer;

    @input
    audio: HangulDeskCoachAudioController;

    @input
    controlRow: HangulDeskCoachControlRowUI;

    @input
    letterPicker: HangulDeskCoachLetterPickerUI;

    @input
    sheetLabels: HangulDeskCoachSheetLabelsUI;

    @input
    completion: HangulDeskCoachCompletionUI;

    @input
    @widget(new SliderWidget(0.3, 3, 0.05))
    strokeDurationSec: number = 1.0;

    @input
    @widget(new SliderWidget(0, 1, 0.05))
    replayGapSec: number = 0.2;

    @input
    completionText: string = "All 8 done";

    // ---- LEAF-readable state (mirrors HangulDeskCoachState; Main owns only the animation/audio counters) ----
    isAnimating: boolean = false;
    chimePlayCount: number = 0;
    lastAction: string = "none";

    private letters: HangulLetter[] = [];
    private state: HangulDeskCoachState = new HangulDeskCoachState([]);
    private started: boolean = false;
    private wired: boolean = false;
    private animToken: number = 0;

    get currentLetterIndex(): number { return this.state.currentLetterIndex; }
    get currentLetterChar(): string {
        const l = this.letters[this.state.currentLetterIndex];
        return l ? l.char : "";
    }
    get shownStrokeCount(): number { return this.state.shownStrokeCount; }
    get strokeCount(): number { return this.state.strokeCount; }
    get completed(): boolean[] { return this.state.completed; }
    get allDone(): boolean { return this.state.allDone; }

    onAwake(): void {
        // Own fields only — siblings have not awoken yet.
        this.letters = loadStrokeData(this.strokeDataAsset);
        this.state = new HangulDeskCoachState(this.letters.map((l) => l.strokes.length));
        this.wired = this.validateInputs();
        this.createEvent("OnStartEvent").bind(() => this.onStart());
        if (this.debugColliders) {
            this.setColliderDebugAll(this.getSceneObject(), true);
        }
    }

    private validateInputs(): boolean {
        const missing: string[] = [];
        if (!this.strokeRenderer) missing.push("strokeRenderer");
        if (!this.audio) missing.push("audio");
        if (!this.controlRow) missing.push("controlRow");
        if (!this.letterPicker) missing.push("letterPicker");
        if (!this.sheetLabels) missing.push("sheetLabels");
        if (!this.completion) missing.push("completion");
        if (missing.length > 0) {
            print("HangulDeskCoachMain: ERROR required @input not wired: " + missing.join(", "));
        }
        if (this.letters.length === 0) {
            print("HangulDeskCoachMain: ERROR no letters loaded from hangul_strokes.json");
        }
        return missing.length === 0 && this.letters.length > 0;
    }

    private onStart(): void {
        if (!this.wired) return;
        this.controlRow.onNextStroke.add(() => this.nextStroke());
        this.controlRow.onReplay.add(() => this.replay());
        this.controlRow.onWroteIt.add(() => this.iWroteIt());
        this.letterPicker.onLetterSelected.add((e) => this.selectLetter(e.index));
        this.letterPicker.setLetters(this.letters.map((l) => l.char));
        this.letterPicker.setInteractable(true);
        this.completion.hideCompletion();
        this.started = true;
        this.loadCurrentLetter();
        this.lastAction = "start";
    }

    // ---------------- Public API (LEAF + UI events) ----------------

    /** Animates the next stroke. Ignored while animating or when every stroke is shown. */
    nextStroke(): boolean {
        if (!this.started || this.isAnimating) return false;
        if (this.state.shownStrokeCount >= this.state.strokeCount) return false;
        this.audio.playClick();
        this.lastAction = "nextStroke";
        const token = ++this.animToken;
        this.animateStroke(this.state.shownStrokeCount, token, () => this.finishAnimation());
        return true;
    }

    /** Clears the guides and redraws every stroke of the current letter in order. */
    replay(): void {
        if (!this.started || this.isAnimating) return;
        this.audio.playClick();
        this.lastAction = "replay";
        this.strokeRenderer.clearGuides();
        this.sheetLabels.hideAllStrokeNumbers();
        this.state.resetStrokes();
        const token = ++this.animToken;
        this.replayFrom(0, token);
    }

    /** Loads a letter by index (0..7) or by its character. Cancels any running animation. */
    selectLetter(indexOrChar: number | string): boolean {
        if (!this.started) return false;
        const index = typeof indexOrChar === "number"
            ? indexOrChar
            : this.letters.findIndex((l) => l.char === indexOrChar);
        if (index < 0 || index >= this.letters.length || Math.floor(index) !== index) return false;
        this.cancelAnimation();
        this.audio.playClick();
        this.state.select(index);
        this.completion.hideCompletion();
        this.loadCurrentLetter();
        this.lastAction = "selectLetter:" + this.currentLetterChar;
        return true;
    }

    /** Marks the letter written once every stroke is shown: chime, picker check, next letter (or completion on ㅇ). */
    iWroteIt(): boolean {
        if (!this.started || this.isAnimating || !this.state.isLetterFullyShown()) return false;
        this.audio.playChime();
        this.chimePlayCount++;
        const result = this.state.markWrittenAndAdvance();
        if (!result) return false;
        this.letterPicker.setCompleted(result.markedIndex, true);
        if (result.moved) {
            this.loadCurrentLetter();
        } else {
            const done = this.state.completed.filter((c) => c).length;
            if (result.allDone) {
                this.completion.showCompletion(this.completionText, "Great work!");
            } else {
                this.completion.showCompletion(done + " of " + this.letters.length + " done",
                    "Pick an unchecked letter");
            }
            this.refreshButtons();
        }
        this.lastAction = "iWroteIt";
        return true;
    }

    // ---------------- Internals ----------------

    private loadCurrentLetter(): void {
        const letter = this.letters[this.state.currentLetterIndex];
        if (!letter) return;
        this.strokeRenderer.loadLetter(letter.strokes);
        this.sheetLabels.hideAllStrokeNumbers();
        this.sheetLabels.setSoundHint(formatSoundHint(letter));
        this.letterPicker.setCurrent(this.state.currentLetterIndex);
        this.refreshButtons();
    }

    private animateStroke(i: number, token: number, onDone: () => void): void {
        this.isAnimating = true;
        this.refreshButtons();
        this.strokeRenderer.setActive(i);
        if (i < STROKE_NUMBER_POOL) {
            const dot = this.strokeRenderer.getStartDotWorldPos(i);
            const labelPos = new vec3(dot.x - STROKE_NUMBER_OFFSET_CM,
                dot.y + (Y_LAYERS.numbers - Y_LAYERS.dots), dot.z - STROKE_NUMBER_OFFSET_CM);
            this.sheetLabels.showStrokeNumber(i, String(i + 1), labelPos);
        }
        this.strokeRenderer.animateStroke(i, this.strokeDurationSec, () => {
            if (token !== this.animToken) return; // cancelled by selectLetter
            this.state.advanceStroke();
            onDone();
        });
    }

    private replayFrom(i: number, token: number): void {
        if (token !== this.animToken) return;
        if (i >= this.state.strokeCount) {
            this.finishAnimation();
            return;
        }
        this.animateStroke(i, token, () => {
            if (i + 1 >= this.state.strokeCount || this.replayGapSec <= 0) {
                this.replayFrom(i + 1, token);
                return;
            }
            const gap = this.createEvent("DelayedCallbackEvent") as DelayedCallbackEvent;
            gap.bind(() => this.replayFrom(i + 1, token));
            gap.reset(this.replayGapSec);
        });
    }

    private finishAnimation(): void {
        this.isAnimating = false;
        this.refreshButtons();
    }

    private cancelAnimation(): void {
        this.animToken++;
        if (this.isAnimating) this.strokeRenderer.cancelAnimation();
        this.isAnimating = false;
    }

    private refreshButtons(): void {
        const fullyShown = this.state.isLetterFullyShown();
        this.controlRow.setAnimating(this.isAnimating);
        this.controlRow.setNextEnabled(!this.isAnimating && !fullyShown);
        this.controlRow.setReplayEnabled(!this.isAnimating);
        this.controlRow.setWroteItEnabled(!this.isAnimating && fullyShown);
    }

    // Walks the tree from `obj` and toggles debugDrawEnabled on every collider/body (Hard Rule 6.7).
    private setColliderDebugAll(obj: SceneObject, enable: boolean): void {
        const c = obj.getComponent("Physics.ColliderComponent") as ColliderComponent | null;
        if (c) c.debugDrawEnabled = enable;
        const b = obj.getComponent("Physics.BodyComponent") as ColliderComponent | null;
        if (b) b.debugDrawEnabled = enable;
        for (let i = 0; i < obj.getChildrenCount(); i++) {
            this.setColliderDebugAll(obj.getChild(i), enable);
        }
    }
}
