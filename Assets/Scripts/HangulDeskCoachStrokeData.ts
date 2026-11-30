/**
 * HangulDeskCoachStrokeData.ts
 * Owns: loading + validating Assets/Data/hangul_strokes.json (the source of truth) into typed letters.
 * Expects: the imported JsonAsset (Main's @input strokeDataAsset); falls back to requireAsset on the same file.
 * Must not: touch the scene. No mirror copy of the data lives in code.
 */

export interface HangulLetter {
    char: string;
    name: string;
    sound: string;
    /** strokes[s][p] = [u, v], normalized 0..1, origin top-left, v DOWN, in drawing order. */
    strokes: number[][][];
}

function isPoint(p: any): boolean {
    return Array.isArray(p) && p.length >= 2 && typeof p[0] === "number" && typeof p[1] === "number";
}

/** Parses and validates the JSON text. Throws with a clear message when the data is malformed. */
export function parseStrokeData(jsonText: string): HangulLetter[] {
    const root = JSON.parse(jsonText);
    if (!root || !Array.isArray(root.letters) || root.letters.length === 0) {
        throw new Error("hangul_strokes.json: missing 'letters' array");
    }
    const out: HangulLetter[] = [];
    for (let i = 0; i < root.letters.length; i++) {
        const l = root.letters[i];
        if (!l || typeof l.char !== "string" || !Array.isArray(l.strokes) || l.strokes.length === 0) {
            throw new Error("hangul_strokes.json: letter " + i + " is malformed");
        }
        const strokes: number[][][] = [];
        for (let s = 0; s < l.strokes.length; s++) {
            const stroke = l.strokes[s];
            if (!Array.isArray(stroke) || stroke.length < 2 || !stroke.every(isPoint)) {
                throw new Error("hangul_strokes.json: letter " + l.char + " stroke " + s + " needs >= 2 [u,v] points");
            }
            strokes.push(stroke.map((p: number[]) => [p[0], p[1]]));
        }
        out.push({
            char: l.char,
            name: typeof l.name === "string" ? l.name : "",
            sound: typeof l.sound === "string" ? l.sound : "",
            strokes: strokes,
        });
    }
    return out;
}

/** Loads the letters from the wired JsonAsset, else from requireAsset on the same file. Returns [] on failure. */
export function loadStrokeData(asset: JsonAsset | null | undefined): HangulLetter[] {
    let json: JsonAsset | null = asset && !isNull(asset) ? asset : null;
    if (!json) {
        try {
            json = requireAsset("../Data/hangul_strokes.json") as JsonAsset;
        } catch (e) {
            print("HangulDeskCoachStrokeData: requireAsset fallback failed: " + e);
        }
    }
    if (!json) {
        print("HangulDeskCoachStrokeData: ERROR no stroke data asset (Assets/Data/hangul_strokes.json)");
        return [];
    }
    try {
        return parseStrokeData(json.getString());
    } catch (e) {
        print("HangulDeskCoachStrokeData: ERROR " + e);
        return [];
    }
}

/** e.g. 'ㄱ giyeok (g/k)' from char 'ㄱ', name 'giyeok', sound 'g / k'. */
export function formatSoundHint(letter: HangulLetter): string {
    const sound = letter.sound.replace(/\s*\/\s*/g, "/");
    return letter.char + " " + letter.name + (sound.length > 0 ? " (" + sound + ")" : "");
}
