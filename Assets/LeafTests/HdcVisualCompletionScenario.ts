/**
 * Visual check helper (not a done criterion): finish ㅇ with real pinches so the completion
 * card shows, then leave the state on screen for a screenshot. Asserts the card is shown and
 * sits beyond the letter box (does not cover the strokes).
 */
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"
import {getMain, log, pinch, waitUntil} from "./HangulLeafHelpers"

// LetterBox spans world z -47..-37 (far edge -47).
const LETTER_BOX_FAR_Z = -47

@component
export class HdcVisualCompletionScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const main = getMain()

    await pinch("LetterCell_7")
    await waitUntil(() => main.currentLetterChar === "ㅇ", 3000, "load ㅇ")
    while (main.shownStrokeCount < main.strokeCount) {
      await pinch("NextStrokeButton")
      await waitUntil(() => !main.isAnimating, 3000, "stroke animation")
      await sleep(150)
    }
    await pinch("IWroteItButton")
    await sleep(400)

    const completion = (main as any)["completion"]
    const shown = completion.isShown()
    const card = findSceneObjectByName("CompletionMessage")
    const p = card.getTransform().getWorldPosition()
    log("VIS completion shown=" + shown + " cardCenter=(" + p.x.toFixed(2) + "," + p.y.toFixed(2) + "," + p.z.toFixed(2) + ")" +
      " letter=" + main.currentLetterChar + " completed=" + JSON.stringify(main.completed))
    expect(shown, "completion card shown after ㅇ").toBe(true)
    // Card is 3.2 cm tall at -70 deg: its near edge is ~1.5 cm in front of the center along z.
    expect(p.z + 1.6 < LETTER_BOX_FAR_Z, "card sits beyond the letter box far edge").toBe(true)
    log("VIS PASS")
  }
}
