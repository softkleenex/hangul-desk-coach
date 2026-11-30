/**
 * Extra (reachability): an inverse-kinematics avatar reaches for the low control row and the
 * letter picker the way a standing/seated user would. A trigger that fails to converge or
 * times out is a real placement finding.
 */
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep, withTimeout} from "Leaf.lspkg/Utils/common/Utils"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {createIKInteractor} from "Leaf.lspkg/Interactors/interactor/ik/visualizer/BitmojiAvatar"
import {getMain, log, waitUntil} from "./HangulLeafHelpers"

@component
export class HdcIKReachScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const main = getMain()
    const ik = createIKInteractor()

    await ik.ready
    const cell = findInteractableByName("LetterCell_4", undefined, true)
    const ev: string[] = []
    const t0 = getTime()
    const stamp = (n: string) => () => ev.push(n + "@" + Math.round((getTime() - t0) * 1000))
    cell.onHoverEnter.add(stamp("hoverEnter"))
    cell.onTriggerStart.add(stamp("triggerStart"))
    cell.onTriggerEnd.add(stamp("triggerEnd"))
    cell.onTriggerCanceled.add(stamp("triggerCanceled"))
    const indirect = (ik.right as any).isIndirect(cell)
    log("IK LetterCell_4 routing: " + (indirect ? "indirect (far-field ray)" : "direct (poke)"))
    await withTimeout(ik.trigger(cell), 20000, "IK reach to LetterCell_4 timed out")
    log("IK LetterCell_4 events: " + JSON.stringify(ev) + " took " + Math.round((getTime() - t0) * 1000) + " ms")
    await sleep(300)
    log("IK after LetterCell_4: letter=" + main.currentLetterChar + " lastAction=" + main.lastAction)
    expect(main.currentLetterChar, "IK pinch on ㅁ cell loads ㅁ").toBe("ㅁ")

    const next = findInteractableByName("NextStrokeButton", undefined, true)
    await withTimeout(ik.trigger(next), 20000, "IK reach to NextStrokeButton timed out")
    await waitUntil(() => !main.isAnimating, 3000, "stroke animation")
    log("IK after NextStrokeButton: shown=" + main.shownStrokeCount + " lastAction=" + main.lastAction)
    expect(main.shownStrokeCount, "IK pinch on Next shows a stroke").toBe(1)
    log("IK PASS")
  }
}
