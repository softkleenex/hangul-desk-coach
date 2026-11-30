/**
 * Done criterion 5: After the last stroke, pinching "I wrote it" plays a chime, checks the
 * letter in the picker, and loads the next letter.
 * Real pinches on NextStrokeButton and IWroteItButton. One logic-only guard
 * (Main.iWroteIt() before the last stroke must be refused) is marked as such in the log.
 */
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"
import {getMain, log, pinch, startSampler, waitUntil} from "./HangulLeafHelpers"

@component
export class HdcC5WroteItScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const main = getMain()
    const picker = (main as any)["letterPicker"]
    const cells = picker["cells"] as {button: any; content: any}[]
    const chimeAudio = findSceneObjectByName("ChimeAudio").getComponent("Component.AudioComponent") as AudioComponent

    const idx0 = main.currentLetterIndex
    const char0 = main.currentLetterChar
    const chime0 = main.chimePlayCount
    const completed0 = main.completed.slice()
    log("C5 before: letter=" + char0 + " index=" + idx0 + " shown=" + main.shownStrokeCount + "/" + main.strokeCount +
      " chimePlayCount=" + chime0 + " completed=" + JSON.stringify(completed0) +
      " chimeTrack=" + (chimeAudio.audioTrack ? chimeAudio.audioTrack.name : "null"))
    expect(completed0[idx0], "current letter not yet checked").toBe(false)
    expect(cells[idx0].content.trailingIcon === null || cells[idx0].content.trailingIcon === undefined,
      "no check icon before").toBe(true)

    // Logic-only guard: before the last stroke, "I wrote it" must be refused.
    const refused = main.iWroteIt()
    log("C5 [logic-only guard] iWroteIt() before last stroke returned " + refused + " chimePlayCount=" + main.chimePlayCount)
    expect(refused, "iWroteIt refused before all strokes shown").toBe(false)
    expect(main.chimePlayCount, "no chime when refused").toBe(chime0)

    // Show every stroke of the current letter with real pinches.
    while (main.shownStrokeCount < main.strokeCount) {
      await pinch("NextStrokeButton")
      await waitUntil(() => !main.isAnimating, 3000, "stroke animation")
      await sleep(150)
    }
    log("C5 all strokes shown: " + main.shownStrokeCount + "/" + main.strokeCount)

    // Real pinch on "I wrote it".
    const sampler = startSampler(() => ({act: main.lastAction, playing: chimeAudio.isPlaying(), chimes: main.chimePlayCount}))
    await pinch("IWroteItButton")
    await sleep(200)
    const samples = await sampler.stop()
    const fired = samples.findIndex((s) => s.v.chimes === chime0 + 1)
    const chimePlaying = fired >= 0 && samples.slice(fired).some((s) => s.v.playing)
    log("C5 chime count rose at +" + (fired >= 0 ? samples[fired].ms.toFixed(0) : "never") + " ms into the pinch; " +
      "ChimeAudio.isPlaying frames after that=" + samples.slice(Math.max(0, fired)).filter((s) => s.v.playing).length)
    await sleep(300)
    const nextChar = main.currentLetterChar
    const isOn = cells.map((c) => !!c.button.isOn)
    const icon = cells[idx0].content.trailingIcon
    log("C5 after IWroteIt pinch: lastAction=" + main.lastAction + " chimePlayCount=" + main.chimePlayCount +
      " chimeAudio.isPlaying(after fire)=" + chimePlaying + " completed=" + JSON.stringify(main.completed) +
      " checkIcon(cell " + idx0 + ")=" + (icon ? icon.name : "null") + " now letter=" + nextChar + " index=" +
      main.currentLetterIndex + " shown=" + main.shownStrokeCount + "/" + main.strokeCount + " pickerIsOn=" + JSON.stringify(isOn))

    expect(main.lastAction, "pinch reached Main.iWroteIt").toBe("iWroteIt")
    expect(main.chimePlayCount, "chime played once").toBe(chime0 + 1)
    expect(chimePlaying, "ChimeAudio playing after the pinch fired").toBe(true)
    expect(main.completed[idx0], "letter marked completed").toBe(true)
    expect(icon !== null && icon !== undefined, "check icon shown on the picker cell").toBe(true)
    expect(main.currentLetterIndex, "next letter loaded").toBe(idx0 + 1)
    expect(nextChar !== char0, "letter changed").toBe(true)
    expect(main.shownStrokeCount, "new letter starts with no strokes").toBe(0)
    expect(isOn[idx0 + 1], "picker marks the new current letter").toBe(true)
    log("C5 PASS")
  }
}
