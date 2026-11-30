/**
 * Done criterion 3: Pinching "Replay" clears the guides and redraws all strokes of the
 * current letter in order.  Uses ㄹ (3 strokes, picker cell 3) so the order is observable.
 * All steps are real pinches (LetterCell_3, NextStrokeButton x2, ReplayButton).
 */
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {getMain, letterBoxChild, log, pinch, ribbonWorldAabb, startSampler, strokeNumberObj, waitUntil} from "./HangulLeafHelpers"

@component
export class HdcC3ReplayScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const main = getMain()

    // Setup: load ㄹ and show its first two strokes so there are guides to clear.
    await pinch("LetterCell_3")
    await sleep(300)
    log("C3 after LetterCell_3: letter=" + main.currentLetterChar + " strokes=" + main.strokeCount)
    expect(main.currentLetterChar, "ㄹ loaded").toBe("ㄹ")
    const n = main.strokeCount
    expect(n, "ㄹ has 3 strokes").toBe(3)
    for (let k = 0; k < 2; k++) {
      await pinch("NextStrokeButton")
      await waitUntil(() => !main.isAnimating && main.shownStrokeCount === k + 1, 4000, "setup stroke " + k)
      await sleep(200)
    }
    log("C3 setup done: shown=" + main.shownStrokeCount + " Ribbon_0/1 on=" + letterBoxChild("Ribbon_0").enabled + "/" +
      letterBoxChild("Ribbon_1").enabled + " StrokeNumber_0/1 on=" + strokeNumberObj(0).enabled + "/" + strokeNumberObj(1).enabled)
    expect(main.shownStrokeCount, "two guides on the sheet before replay").toBe(2)
    expect(letterBoxChild("Ribbon_1").enabled, "guide 1 visible before replay").toBe(true)
    expect(strokeNumberObj(1).enabled, "number 2 visible before replay").toBe(true)

    // Replay, sampled every frame across the pinch.
    const ext0 = () => {
      const a = ribbonWorldAabb(0)
      return a ? (a.max.x - a.min.x) + (a.max.z - a.min.z) : 0
    }
    const extBefore = ext0()
    const sampler = startSampler(() => ({
      act: main.lastAction,
      shown: main.shownStrokeCount,
      anim: main.isAnimating,
      ribbons: [0, 1, 2].map((j) => letterBoxChild("Ribbon_" + j).enabled),
      nums: [0, 1, 2].map((j) => strokeNumberObj(j).enabled),
      ext0: ext0(),
    }))
    await pinch("ReplayButton")
    expect(main.lastAction, "pinch reached Main.replay").toBe("replay")
    await waitUntil(() => !main.isAnimating && main.shownStrokeCount === n, 8000, "replay to finish")
    await sleep(100)
    const samples = await sampler.stop()

    const r0 = samples.findIndex((s) => s.v.act === "replay")
    expect(r0 >= 0, "replay observed").toBe(true)
    const first = samples[r0].v
    log("C3 first frame after Replay fired (+" + samples[r0].ms.toFixed(0) + " ms into pinch): shown=" + first.shown +
      " anim=" + first.anim + " ribbons=" + JSON.stringify(first.ribbons) + " numbers=" + JSON.stringify(first.nums) +
      " ribbon0 extent before=" + extBefore.toFixed(2) + " now=" + first.ext0.toFixed(2))
    expect(first.shown, "guides reset (count 0)").toBe(0)
    expect(first.anim, "replay animating").toBe(true)
    expect(first.ribbons[1], "guide 1 cleared").toBe(false)
    expect(first.ribbons[2], "guide 2 cleared").toBe(false)
    expect(first.nums[1], "number 2 cleared").toBe(false)
    expect(first.ribbons[0], "stroke 1 redrawing").toBe(true)
    expect(first.ext0, "stroke 1 restarted from its start (shorter than the full guide)").toBeLessThan(extBefore - 2)

    const appearMs: number[] = new Array(n).fill(-1)
    const doneMs: number[] = new Array(n).fill(-1)
    const order: number[] = []
    let lastShown = 0
    for (let k = r0; k < samples.length; k++) {
      const s = samples[k]
      const now = s.ms - samples[r0].ms
      for (let j = 0; j < n; j++) {
        if (appearMs[j] < 0 && s.v.ribbons[j]) {
          appearMs[j] = now
          order.push(j)
        }
      }
      while (lastShown < s.v.shown) {
        doneMs[lastShown] = now
        lastShown++
      }
    }
    const total = doneMs[n - 1]
    log("C3 redraw order=" + JSON.stringify(order) + " appearMs=" + JSON.stringify(appearMs.map((x) => Math.round(x))) +
      " doneMs=" + JSON.stringify(doneMs.map((x) => Math.round(x))) + " total=" + Math.round(total) + "ms shown=" +
      main.shownStrokeCount + " isAnimating=" + main.isAnimating)

    expect(main.shownStrokeCount, "all strokes redrawn").toBe(n)
    expect(main.isAnimating, "replay finished").toBe(false)
    expect(JSON.stringify(order), "strokes redrawn in order").toBe(JSON.stringify([0, 1, 2]))
    for (let i = 0; i < n; i++) {
      expect(doneMs[i] >= 0, "stroke " + i + " completed").toBe(true)
      expect(letterBoxChild("Ribbon_" + i).enabled, "ribbon " + i + " visible after replay").toBe(true)
      expect(strokeNumberObj(i).enabled, "number " + i + " visible after replay").toBe(true)
      if (i > 0) {
        expect(appearMs[i], "stroke " + i + " starts after stroke " + (i - 1) + " finished").toBeGreaterThan(doneMs[i - 1] - 1)
        expect(doneMs[i], "stroke " + i + " finishes after stroke " + (i - 1)).toBeGreaterThan(doneMs[i - 1])
      }
    }
    // 3 x 1.0 s strokes + 2 x 0.2 s gaps = ~3.4 s
    expect(total, "replay duration ~3.4 s").toBeGreaterThan(2800)
    log("C3 PASS")
  }
}
