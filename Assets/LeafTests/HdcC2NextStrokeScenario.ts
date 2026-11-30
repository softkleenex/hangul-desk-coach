/**
 * Done criterion 2: Pinching "Next stroke" animates the next stroke growing from its
 * numbered start dot in the correct direction.  (Real pinch on NextStrokeButton.)
 * A per-frame sampler runs across the pinch, because the simulated hand pinch takes ~2 s
 * and the button fires part-way through it.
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
  startSampler,
  strokeNumberObj,
  strokeNumberText,
  strokeWorldPoints,
  waitUntil,
} from "./HangulLeafHelpers"

@component
export class HdcC2NextStrokeScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const main = getMain()
    const renderer = getRenderer()
    const before = main.shownStrokeCount
    const i = before
    log("C2 before: letter=" + main.currentLetterChar + " shown=" + before + "/" + main.strokeCount)
    expect(before < main.strokeCount, "a stroke is left to show").toBe(true)
    expect(letterBoxChild("Ribbon_" + i).enabled, "ribbon hidden before pinch").toBe(false)
    expect(letterBoxChild("StartDot_" + i).enabled, "start dot hidden before pinch").toBe(false)

    const pts = strokeWorldPoints(i)
    const start = pts[0]
    const end = pts[pts.length - 1]
    const dir = pts[1].sub(start).normalize()
    const dot = renderer.getStartDotWorldPos(i)
    log("C2 stroke " + i + " start=" + fmt(start) + " firstDir=" + fmt(dir) + " end=" + fmt(end) + " startDot=" + fmt(dot))
    expect(new vec3(dot.x - start.x, 0, dot.z - start.z).length, "start dot at stroke start").toBeLessThan(0.05)

    const sampler = startSampler(() => ({
      anim: main.isAnimating,
      shown: main.shownStrokeCount,
      ribbonOn: letterBoxChild("Ribbon_" + i).enabled,
      dotOn: letterBoxChild("StartDot_" + i).enabled,
      numOn: strokeNumberObj(i).enabled,
      aabb: ribbonWorldAabb(i),
    }))
    await pinch("NextStrokeButton")
    expect(main.lastAction, "pinch reached Main.nextStroke").toBe("nextStroke")
    await waitUntil(() => !main.isAnimating && main.shownStrokeCount > before, 4000, "stroke animation to finish")
    await sleep(100)
    const samples = await sampler.stop()

    const firstAnim = samples.findIndex((s) => s.v.anim)
    const firstDone = samples.findIndex((s) => s.v.shown === before + 1)
    expect(firstAnim >= 0, "animation observed").toBe(true)
    expect(firstDone > firstAnim, "count increments after animation start").toBe(true)
    const tStart = samples[firstAnim].ms
    const duration = samples[firstDone].ms - tStart
    const s0 = samples[firstAnim].v
    log("C2 animation start at +" + tStart.toFixed(0) + " ms into pinch; duration=" + duration.toFixed(0) +
      " ms; frames animating=" + (firstDone - firstAnim) + "; on first frame ribbonOn=" + s0.ribbonOn +
      " dotOn=" + s0.dotOn + " numOn=" + s0.numOn)
    expect(s0.ribbonOn, "ribbon enabled when animation starts").toBe(true)
    expect(s0.dotOn, "start dot enabled when animation starts").toBe(true)
    expect(s0.numOn, "stroke number enabled when animation starts").toBe(true)
    expect(duration, "growth lasts ~strokeDurationSec (1.0 s)").toBeGreaterThan(800)
    expect(duration, "growth lasts ~strokeDurationSec (1.0 s)").toBeLessThan(1500)

    // Number label next to its start dot
    const numPos = strokeNumberObj(i).getTransform().getWorldPosition()
    const numDist = new vec3(numPos.x - dot.x, 0, numPos.z - dot.z).length
    log("C2 number text='" + strokeNumberText(i) + "' distToDot=" + numDist.toFixed(2) + " cm")
    expect(strokeNumberText(i), "stroke number label").toBe(String(i + 1))
    expect(numDist, "number sits next to its start dot (<1.5 cm)").toBeLessThan(1.5)

    // Growth: from the start dot, along the stroke direction, monotonically
    const growth = samples.slice(firstAnim, firstDone).filter((s) => s.v.aabb !== null)
    const ext = (a: {min: vec3; max: vec3}) => (a.max.x - a.min.x) + (a.max.z - a.min.z)
    let monotonic = true
    for (let k = 1; k < growth.length; k++) {
      if (ext(growth[k].v.aabb) < ext(growth[k - 1].v.aabb) - 0.01) monotonic = false
    }
    const early = growth.find((s) => s.ms >= tStart + 300) ?? growth[0]
    const ea = early.v.aabb
    const ec = ea.min.add(ea.max).uniformScale(0.5)
    const along = new vec3(ec.x - start.x, 0, ec.z - start.z).dot(dir)
    log("C2 growth: " + growth.length + " frames, extent first=" + ext(growth[0].v.aabb).toFixed(2) +
      " @+" + (early.ms - tStart).toFixed(0) + "ms=" + ext(ea).toFixed(2) + " last=" +
      ext(growth[growth.length - 1].v.aabb).toFixed(2) + " monotonic=" + monotonic +
      "; early aabb=" + fmt(ea.min) + ".." + fmt(ea.max) + " centre along firstDir=" + along.toFixed(2) + " cm")
    expect(aabbContainsXZ(ea, start, 0.3), "early ribbon starts at the start dot").toBe(true)
    expect(aabbContainsXZ(ea, end, 0.05), "early ribbon has not reached the end").toBe(false)
    expect(along, "ribbon grows along the stroke direction").toBeGreaterThan(0.5)
    expect(monotonic, "ribbon length never shrinks while growing").toBe(true)
    expect(ext(growth[growth.length - 1].v.aabb), "ribbon grew").toBeGreaterThan(ext(growth[0].v.aabb) + 3)

    const full = ribbonWorldAabb(i)
    log("C2 done: shown=" + main.shownStrokeCount + " full aabb=" + fmt(full.min) + ".." + fmt(full.max))
    expect(main.shownStrokeCount, "shownStrokeCount incremented by 1").toBe(before + 1)
    expect(aabbContainsXZ(full, start, 0.3) && aabbContainsXZ(full, end, 0.3), "full ribbon spans start..end").toBe(true)
    expect(letterBoxChild("Ribbon_" + i).enabled, "ribbon stays as a guide").toBe(true)
    log("C2 PASS")
  }
}
