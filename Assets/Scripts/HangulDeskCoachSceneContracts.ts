/**
 * HangulDeskCoachSceneContracts.ts
 * Owns: stable SceneObject names (bootstrap authors them, LEAF finds them by name),
 * asset paths, the LetterBox geometry and the y layers of the sheet overlay.
 * Expects: nothing (plain constants, no scene access).
 * Must not: touch the scene or hold state.
 */

export const SceneNames = {
    root: "HangulDeskCoachRoot",
    desk: "Desk",
    practiceSheet: "PracticeSheet",
    letterBox: "LetterBox",
    controlRow: "ControlRow",
    nextStrokeButton: "NextStrokeButton",
    replayButton: "ReplayButton",
    iWroteItButton: "IWroteItButton",
    letterPicker: "LetterPicker",
    letterCellPrefix: "LetterCell_", // LetterCell_0 .. LetterCell_7
    soundHint: "SoundHint",
    strokeNumbers: "StrokeNumbers",
    completionMessage: "CompletionMessage",
};

export const AssetPaths = {
    strokeData: "Assets/Data/hangul_strokes.json",
    chime: "Assets/GeneratedSFX/Chime.wav",
    buttonClick: "Assets/GeneratedSFX/ButtonClick.wav",
};

/** LetterBox: flat on the sheet, 10 x 10 cm, centre at world (0, -29.86, -42). */
export const LETTER_BOX = {
    sizeCm: 10,
    worldX: 0,
    worldY: -29.86,
    worldZ: -42,
};

/** World y of each overlay layer (cm). Stacked so nothing z-fights on the sheet. */
export const Y_LAYERS = {
    ghost: -29.88,
    guides: -29.86,
    active: -29.85,
    dots: -29.84,
    numbers: -29.83,
};

/** Stroke number label offset from its start dot, toward -x and -z (up-left on the sheet). */
export const STROKE_NUMBER_OFFSET_CM = 1.1; // per axis (-x,-z): number sits just outside the 0.45 cm start dot

/** Maximum stroke-number labels in the SheetLabels pool. */
export const STROKE_NUMBER_POOL = 4;

/**
 * Normalized data point (u right, v DOWN, 0..1, origin top-left) -> LetterBox LOCAL position.
 * Data v grows toward the user, which is +z. The y offset puts the point on `layerWorldY`
 * when the LetterBox sits at LETTER_BOX.worldY with identity rotation/scale.
 */
export function normToLetterBoxLocal(u: number, v: number, layerWorldY: number): vec3 {
    return new vec3(
        (u - 0.5) * LETTER_BOX.sizeCm,
        layerWorldY - LETTER_BOX.worldY,
        (v - 0.5) * LETTER_BOX.sizeCm
    );
}
