---
status: approved
---

# Design brief: Hangul Desk Coach

<!-- Filled in by plan-lens from the learner's interview. Use the learner's words. Mark any value they didn't choose as (default). -->

## The one spatial moment
I'm sitting at my desk with a sheet of paper. On the paper I see a practice box with a faint grey letter, and the next stroke glows and draws itself in the direction I should move the pen, with a small number where it starts. I trace it with my real pen, then move on to the next stroke.

## Why it belongs on glasses
- Uses: draws in the world; leaves your body free
- Why it's better than the phone or laptop version: I want to learn to write Korean letters with a real pen on real paper. Glasses can draw the stroke order right on my paper, one stroke at a time, while my hands stay on the pen and the paper.

## Product or overlay
- Type: overlay: it responds to my real sheet of paper
- What the real version would sense: my sheet of paper (it would find it on the desk)
- Stand-in for the preview: a virtual desk with a virtual A5 practice sheet lying flat on it. The Lens also can't read my handwriting, so I pinch an "I wrote it" button when I'm done with a letter.

## Where things live
- Where the user is looking during the main task: down at the practice sheet on the desk, where the pen is.
- Virtual desk: under the sheet, sized so the sheet, button row and letter picker all fit on it, about 80 x 50 cm (default).
- Practice sheet: flat on the desk, about 40 cm in front of me and about 30 cm below my eyes, A5 size (15 x 21 cm).
- Letter box: on the sheet, about 10 x 10 cm.
- Stroke animation: drawn right on the sheet, inside the letter box, at the size I should write. Each stroke has a small number at its start dot.
- Buttons ("Next stroke", "Replay", "I wrote it"): a short row standing just behind the far edge of the sheet, tilted toward me, each at least 4 cm wide.
- Letter picker (8 consonants: ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅅ ㅇ (default: the 8 in the stroke data)): a small strip to the right of the sheet, also on the desk. It sits in view together with the buttons and isn't covered by my hand while I write.
- Sound hint: a small label under the letter box, like "ㄱ giyeok (g/k)".

## Hands and input
- "Next stroke", "Replay", "I wrote it": pinch the button.
- Pick a letter: pinch that letter in the picker.
- Nothing else. My real hand holds a pen, so one quick pinch is enough.
- Targets are big and highlight when aimed at.
- Voice (if any) and the button that does the same job: no voice.

## When things show
- Ghost letter: always visible on the sheet while practicing, faint grey (light enough to show on an additive display).
- Each stroke: animates when I press "Next stroke" (about 1 second per stroke, default), then stays as a thin guide line; the current stroke is brighter.
- "Replay": clears the guides and redraws all strokes of the current letter in order.
- "I wrote it" button: lights up after the last stroke. Pinching it plays a short chime, puts a check mark on the letter in the picker, and loads the next letter.
- After the last letter (ㅇ): pinching "I wrote it" stays on ㅇ and shows a completion message like "All 8 done".
- Buttons: dim while a stroke is animating so they don't distract.
- If something needs attention out of view: none; everything sits on the desk in view.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. On start, a 15 x 21 cm practice sheet lies flat on a desk in front of and below the user, showing a grey ㄱ.
2. Pinching "Next stroke" animates the next stroke growing from its numbered start dot in the correct direction.
3. Pinching "Replay" clears the guides and redraws all strokes of the current letter in order.
4. Pinching ㅁ in the letter picker loads ㅁ, and "Next stroke" then shows its 3 strokes in order.
5. After the last stroke, pinching "I wrote it" plays a chime, checks the letter in the picker, and loads the next letter.

## Out of scope
- Handwriting recognition and finding real paper (faked with the virtual sheet and the "I wrote it" button).
- Vowels and full syllables.
- Saving progress between sessions.
- Voice.
- Recording or identifying anyone: only my own desk and paper.

## Risks and open questions
- Letter picker kept to the right of the sheet by my choice. At ~50 cm eye distance the SPECS view is only about 34 x 20 cm, so on real glasses the strip may sit near the edge of view. Preview unaffected; feel unproven.
- Main content is ~50 cm from the eyes, closer than the ~1 m display focus. Comfort over a long practice session is feel unproven.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.
- Use the stroke data in `Assets/Data/hangul_strokes.json` for letters, stroke order and stroke direction. Coordinates are normalized 0..1 inside one square cell, origin top-left, x right, y DOWN. Each stroke is a polyline in drawing order; render it as a line that grows from its first point to its last. Each letter also has a name and sound for the sound hint label (e.g. ㄱ, giyeok, g / k).

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
