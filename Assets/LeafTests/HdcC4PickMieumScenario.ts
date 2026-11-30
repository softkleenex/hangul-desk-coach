/**
 * Done criterion 4: Pinching ㅁ in the letter picker loads ㅁ, and "Next stroke" then shows
 * its 3 strokes in order.  Real pinches on LetterCell_4 and NextStrokeButton (x3).
 */
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {
  aabbContainsXZ,
  fmt,
  getMain,
  getRenderer,
  letterBoxChild,
  log,
  pinch,
  ribbonWorldAabb,
  strokeNumberObj,
  strokeNumberText,
  startSampler,
  strokeWorldPoints,
  waitUntil,
} from "./HangulLeafHelpers"

@component
export class HdcC4PickMieumScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const main = getMain()
    const picker = (main as any)["letterPicker"]
    log("C4 before: letter=" + main.currentLetterChar + " index=" + main.currentLetterIndex)

    await pinch("LetterCell_4")
    await sleep(300)
    const cells = picker["cells"] as {button: any}[]
    const isOn = cells.map((c) => !!c.button.isOn)
    log("C4 after LetterCell_4: letter=" + main.currentLetterChar + " index=" + main.currentLetterIndex +
      " strokes=" + main.strokeCount + " shown=" + main.shownStrokeCount + " lastAction=" + main.lastAction +
      " pickerIsOn=" + JSON.stringify(isOn))
    expect(main.lastAction, "pinch reached Main.selectLetter").toBe("selectLetter:ㅁ")
    expect(main.currentLetterChar, "ㅁ loaded").toBe("ㅁ")
    expect(main.currentLetterIndex, "index 4").toBe(4)
    expect(main.strokeCount, "ㅁ has 3 strokes").toBe(3)
    expect(main.shownStrokeCount, "no strokes shown yet").toBe(0)
    expect(isOn[4], "ㅁ cell marked current").toBe(true)
    expect(isOn.filter((x) => x).length, "only one cell marked").toBe(1)
    for (let i = 0; i < 3; i++) {
      expect(letterBoxChild("Ribbon_" + i) !== null, "Ribbon_" + i + " built for ㅁ").toBe(true)
      expect(letterBoxChild("Ribbon_" + i).enabled, "Ribbon_" + i + " hidden before Next").toBe(false)
    }
    expect(letterBoxChild("Ribbon_3") === null, "no 4th ribbon").toBe(true)

    const renderer = getRenderer()
    for (let k = 1; k <= 3; k++) {
      const i = k - 1
      const pts = strokeWorldPoints(i)
      const start = pts[0]
      const end = pts[pts.length - 1]
      const sampler = startSampler(() => ({anim: main.isAnimating, shown: main.shownStrokeCount, aabb: ribbonWorldAabb(i)}))
      await pinch("NextStrokeButton")
      await waitUntil(() => !main.isAnimating && main.shownStrokeCount === k, 4000, "stroke " + k + " animation")
      await sleep(100)
      const samples = await sampler.stop()
      const a0 = samples.findIndex((s) => s.v.anim)
      const aEnd = samples.findIndex((s) => s.v.shown === k)
      expect(a0 >= 0 && aEnd > a0, "stroke " + k + " animated before completing").toBe(true)
      const durMs = samples[aEnd].ms - samples[a0].ms
      const midS = samples.slice(a0, aEnd).find((s) => s.ms >= samples[a0].ms + 300 && s.v.aabb !== null)
      const mid = midS.v.aabb
      const midHasStart = aabbContainsXZ(mid, start, 0.3)
      const midHasEnd = aabbContainsXZ(mid, end, 0.05)
      const full = ribbonWorldAabb(i)
      const enabled = [0, 1, 2].map((j) => letterBoxChild("Ribbon_" + j).enabled)
      const dotPos = renderer.getStartDotWorldPos(i)
      log("C4 Next #" + k + ": shown=" + main.shownStrokeCount + " ribbonsOn=" + JSON.stringify(enabled) +
        " number='" + strokeNumberText(i) + "' numOn=" + strokeNumberObj(i).enabled + " start=" + fmt(start) +
        " end=" + fmt(end) + " dot=" + fmt(dotPos) + " durMs=" + durMs.toFixed(0) + " midHasStart=" + midHasStart + " midHasEnd=" + midHasEnd +
        " full=" + fmt(full.min) + ".." + fmt(full.max))
      expect(main.shownStrokeCount, "shown after Next #" + k).toBe(k)
      for (let j = 0; j < 3; j++) {
        expect(enabled[j], "ribbon " + j + " visibility after Next #" + k).toBe(j < k)
      }
      expect(strokeNumberObj(i).enabled, "number " + k + " visible").toBe(true)
      expect(strokeNumberText(i), "number label").toBe(String(k))
      expect(dotPos.distance(new vec3(start.x, dotPos.y, start.z)), "start dot at stroke start").toBeLessThan(0.05)
      expect(midHasStart, "stroke " + k + " grows from its start dot").toBe(true)
      expect(midHasEnd, "stroke " + k + " not complete mid-way").toBe(false)
      expect(aabbContainsXZ(full, start, 0.3) && aabbContainsXZ(full, end, 0.3), "stroke " + k + " full").toBe(true)
    }
    log("C4 PASS")
  }
}
