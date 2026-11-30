/**
 * Done criterion 1: On start, a 15 x 21 cm practice sheet lies flat on a desk in front of
 * and below the user, showing a grey ㄱ.  (Observation only - no interaction.)
 */
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {fmt, getMain, letterBoxChild, log} from "./HangulLeafHelpers"

@component
export class HdcC1StartSheetScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const main = getMain()

    // --- Letter state ---
    log("C1 currentLetterIndex=" + main.currentLetterIndex + " char=" + main.currentLetterChar +
      " shown=" + main.shownStrokeCount + "/" + main.strokeCount + " lastAction=" + main.lastAction)
    expect(main.currentLetterChar, "start letter").toBe("ㄱ")
    expect(main.currentLetterIndex, "start index").toBe(0)
    expect(main.shownStrokeCount, "no stroke shown at start").toBe(0)

    // --- Sheet size + flatness ---
    const sheet = findSceneObjectByName("PracticeSheet")
    expect(sheet.isEnabledInHierarchy, "PracticeSheet enabled").toBe(true)
    const st = sheet.getTransform()
    const sheetPos = st.getWorldPosition()
    const sheetScale = st.getWorldScale()
    const sheetRmv = sheet.getComponent("Component.RenderMeshVisual") as RenderMeshVisual
    const sMin = sheetRmv.worldAabbMin()
    const sMax = sheetRmv.worldAabbMax()
    const sizeX = sMax.x - sMin.x
    const sizeY = sMax.y - sMin.y
    const sizeZ = sMax.z - sMin.z
    const up = st.up.normalize()
    log("C1 sheet pos=" + fmt(sheetPos) + " scale=" + fmt(sheetScale) + " aabbSize=" +
      fmt(new vec3(sizeX, sizeY, sizeZ)) + " up=" + fmt(up))
    expect(sizeX, "sheet width ~15 cm").toBeCloseTo(15, 0)
    expect(sizeZ, "sheet depth ~21 cm").toBeCloseTo(21, 0)
    expect(sizeY, "sheet is flat (thickness)").toBeLessThan(0.2)
    expect(up.y, "sheet normal points up").toBeGreaterThan(0.99)

    // --- On a desk ---
    const desk = findSceneObjectByName("Desk")
    expect(desk.isEnabledInHierarchy, "Desk enabled").toBe(true)
    const deskRmv = desk.getComponent("Component.RenderMeshVisual") as RenderMeshVisual
    const dMin = deskRmv.worldAabbMin()
    const dMax = deskRmv.worldAabbMax()
    log("C1 desk aabb min=" + fmt(dMin) + " max=" + fmt(dMax))
    const gap = sheetPos.y - dMax.y
    log("C1 sheet height above desk top=" + gap.toFixed(3) + " cm")
    expect(gap, "sheet not below desk top").toBeGreaterThan(-0.01)
    expect(gap, "sheet rests on desk top (<0.5 cm)").toBeLessThan(0.5)
    expect(sMin.x >= dMin.x && sMax.x <= dMax.x && sMin.z >= dMin.z && sMax.z <= dMax.z,
      "sheet footprint inside desk top").toBe(true)

    // --- In front of and below the user (camera) ---
    const camObj = findSceneObjectByName("Camera Object")
    const ct = camObj.getTransform()
    const camPos = ct.getWorldPosition()
    const look = ct.back.normalize() // camera looks along local -Z
    const toSheet = sheetPos.sub(camPos)
    const horiz = new vec3(toSheet.x, 0, toSheet.z)
    const lookH = new vec3(look.x, 0, look.z).normalize()
    const depression = (Math.atan2(-toSheet.y, horiz.length) * 180) / Math.PI
    const yaw = (Math.acos(Math.min(1, horiz.normalize().dot(lookH))) * 180) / Math.PI
    log("C1 camera pos=" + fmt(camPos) + " look=" + fmt(look) + " toSheet=" + fmt(toSheet) +
      " depressionDeg=" + depression.toFixed(1) + " yawOffDeg=" + yaw.toFixed(1) +
      " dist=" + toSheet.length.toFixed(1))
    expect(toSheet.dot(look), "sheet in front of camera").toBeGreaterThan(0)
    expect(yaw, "sheet straight ahead (yaw < 15 deg)").toBeLessThan(15)
    expect(toSheet.y, "sheet below eye level").toBeLessThan(-10)
    expect(depression, "sheet 20-60 deg below eye line").toBeGreaterThan(20)
    expect(depression, "sheet 20-60 deg below eye line").toBeLessThan(60)

    // --- Grey ㄱ ghost on the sheet ---
    const ghost = letterBoxChild("Ghost")
    expect(ghost !== null, "Ghost object exists under LetterBox").toBe(true)
    expect(ghost.isEnabledInHierarchy, "Ghost visible").toBe(true)
    const gRmv = ghost.getComponent("Component.RenderMeshVisual") as RenderMeshVisual
    expect(gRmv.mesh !== null && gRmv.mesh !== undefined, "Ghost has a mesh").toBe(true)
    const c = gRmv.mainMaterial.mainPass.baseColor as vec4
    const gMin = gRmv.worldAabbMin()
    const gMax = gRmv.worldAabbMax()
    log("C1 ghost color=(" + c.r.toFixed(2) + "," + c.g.toFixed(2) + "," + c.b.toFixed(2) + "," + c.a.toFixed(2) +
      ") aabb min=" + fmt(gMin) + " max=" + fmt(gMax))
    expect(Math.abs(c.r - c.g) < 0.05 && Math.abs(c.g - c.b) < 0.05, "ghost colour is neutral grey").toBe(true)
    expect(c.r, "ghost grey not white").toBeLessThan(0.8)
    expect(c.r, "ghost grey not black").toBeGreaterThan(0.3)
    // ㄱ stroke spans u 0.22..0.76, v 0.22..0.80 of a 10 cm box -> ~5.4 x 5.8 cm (+ ghost width)
    expect(gMax.x - gMin.x, "ghost ㄱ width").toBeGreaterThan(5)
    expect(gMax.z - gMin.z, "ghost ㄱ depth").toBeGreaterThan(5)
    expect(gMin.x >= sMin.x && gMax.x <= sMax.x && gMin.z >= sMin.z && gMax.z <= sMax.z,
      "ghost lies on the sheet").toBe(true)
    expect(gMin.y - sheetPos.y, "ghost just above sheet surface").toBeLessThan(0.2)
    log("C1 PASS")
  }
}
