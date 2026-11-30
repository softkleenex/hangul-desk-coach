# Hangul Desk Coach — a SPECS Lens

![Hangul Desk Coach: strokes draw themselves on the practice sheet, then all 8 letters are checked off (Lens Studio Interactive Preview)](docs/readme_hero.gif)

<sub>Recorded in Lens Studio Interactive Preview. The hand is LEAF's simulated pinch. · [Full 76 s demo on YouTube](https://youtu.be/YKSn9cbpAKU)</sub>

Learn to write Korean consonants with a real pen on real paper. The Lens lays a practice box on your sheet and draws each stroke in order, at the size you should write it, so your hands stay on the pen and your eyes stay on the paper.

Built for **Learn AR with SPECS (Round 2)** on Devpost.

- Demo video (YouTube): https://youtu.be/YKSn9cbpAKU
- Planning doc: [`devpost/design-brief.md`](devpost/design-brief.md) (written with the Devpost Learn `plan-lens` skill)

## What it does
- A virtual desk with an A5 practice sheet (15 x 21 cm) lies about 40 cm in front of and 30 cm below your eyes. The sheet shows a faint grey letter in a 10 x 10 cm box.
- **Next stroke** draws the next stroke growing from a numbered start dot, in the direction the pen should move. Earlier strokes stay as thin guides.
- **Replay** clears the guides and redraws the whole letter in order.
- **I wrote it** (enabled after the last stroke) plays a chime, puts a check mark on the letter in the picker, and loads the next letter.
- A letter picker on the right of the sheet holds the 8 basic consonants: ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅅ ㅇ. A label under the box shows the letter's name and sound (for example `ㄱ giyeok (g/k)`).

## How it was made
1. **Planned** with the Devpost Learn skill pack (`npx skills add challengepost/learn-specs --all -y`, then `plan-lens`). The participant answered the interview and made the design decisions; an AI assistant typed the English answers on their behalf. The approved brief is `devpost/design-brief.md`.
2. **Built** by Claude Code through Snap's CLAD plugin (`ls-clad` 1.1.0) and the Lens Studio MCP, in **Lens Studio 5.23.2** (SPECS Base Template, Spectacles Interaction Kit 2.0, Spectacles UI Kit 2.0). CLAD step records are in `.clad/steps/` (local paths replaced with `<project>` / `~`).
3. **Tested** with LEAF v2.0.2 scenarios in `Assets/LeafTests/`, run in the Lens Studio preview.

### Scene
`HangulDeskCoachRoot` > `Desk` (80 x 50 cm) / `PracticeSheet` (A5) / `LetterBox` (stroke renderer) / `SoundHint` / `StrokeNumbers` / `ControlRow` (Next stroke, Replay, I wrote it) / `LetterPicker` (8 cells) / `CompletionMessage` / audio. Scripts are in `Assets/Scripts/`.

## LEAF results (done criteria from the brief)

| # | Done criterion | LEAF scenario | Result |
|---|---|---|---|
| 1 | On start, a 15 x 21 cm practice sheet lies flat on a desk in front of and below the user, showing a grey ㄱ | `hdc-c1-start-sheet` | PASS |
| 2 | Pinching "Next stroke" animates the next stroke growing from its numbered start dot in the correct direction | `hdc-c2-next-stroke` | PASS |
| 3 | Pinching "Replay" clears the guides and redraws all strokes of the current letter in order | `hdc-c3-replay` | PASS |
| 4 | Pinching ㅁ in the letter picker loads ㅁ, and "Next stroke" then shows its 3 strokes in order | `hdc-c4-pick-mieum` | PASS |
| 5 | After the last stroke, pinching "I wrote it" plays a chime, checks the letter in the picker, and loads the next letter | `hdc-c5-wrote-it` | PASS |

**5 of 5 done criteria pass** (re-run on 2026-12-01 after the readability fixes below). The scenarios press the real buttons with simulated pinches; `hdc-c5` also has one logic-only guard (calling `iWroteIt()` before the last stroke must be refused), marked as such in its log.

Not verified yet:
- `hdc-ik-reach` (an extra scenario, not a done criterion) **fails**. It moves the simulated hand through LEAF 2.0.2's inverse-kinematics path, which we believe cannot drive the hand interactor of the older SIK 2.0 in this project. The same button passes with a direct hand pinch. This is our reading of the failure, not a confirmed cause.
- The chime is checked by a play counter and the assigned audio track, not by listening to it.
- The "All 8 done" message after the last letter (ㅇ) is not a done criterion. An extra scenario, `hdc-visual-completion`, passes, and a full run through all 8 letters in Interactive Preview shows the message above the letter box (checked by eye on 2026-12-01).
- Comfort on real glasses (content at ~50 cm, picker near the edge of the SPECS field of view) is untested; no SPECS device was used.

## Design fixes after judging in the preview
A frame-by-frame check of the preview (2026-12-01) found readability problems. The fixes were given to CLAD as design notes, and the tests were re-run:
- Button labels wrapped mid-word ("Nex / t / stro"). They now fit on one line.
- Letter-picker glyphs and the sound-hint label had too little contrast. They are now darker and larger.
- The stroke-start numbers were tiny. They are now larger amber numbers. In ㄷ, ㄹ and ㅁ two strokes start at the same point, so two numbers can sit close together.
- "I wrote it" now visibly lights up after the last stroke.
- The completion card covered the letter. It now sits above the letter box with dark text, and the last check mark is visible.

## Run it
1. Open `HangulDeskCoach.esproj` in Lens Studio 5.23.2 (the project uses SIK/UI Kit 2.0 and LEAF 2.0.2, which do not load in 5.25's InteractionKit 4.0 line).
2. Open the Preview panel and switch to Interactive Preview. The sheet is below eye level: right-drag to look down. Click = pinch, WASD to move, Q/E down/up.
3. To run the tests, open the LEAF panel and run the `hdc-*` scenarios (`LeafIndex` object in the scene).

## Pre-existing work and third-party material (disclosure)
- `Assets/Data/hangul_strokes.json` (stroke-order data for 8 consonants, 17 strokes) is **pre-existing work**: it was prepared by hand on 2026-11-30, during the submission period but before the CLAD build, and copied into the project.
- Lens Studio SPECS Base Template, Spectacles Interaction Kit, Spectacles UI Kit, Icons, Motion, LEAF and AiPreviewAgentInspect packages from Snap (`Packages/`).
- Font: Noto Sans KR (SIL Open Font License), for the Korean letters.
- Generated by CLAD during the build: the four button/check icons in `Assets/Icons/` and the two sounds in `Assets/GeneratedSFX/` (`Chime.wav`, `ButtonClick.wav`, made by CLAD's procedural SFX tool; generator scripts in `tempAssetGen/`). No 3D models or textures were generated; the desk, sheet, letter box and strokes are built from primitives and lines.
- `agent/skills/plan-lens` and `.claude/skills/plan-lens` are the Devpost Learn skill pack (challengepost/learn-specs).

## License
MIT (see `LICENSE`). Third-party packages and the font keep their own licenses.
