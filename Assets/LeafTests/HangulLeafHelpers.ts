/**
 * Shared helpers for the Hangul Desk Coach LEAF scenarios (test-only, not part of the Lens).
 * Pinches drive the real SIK right HandInteractor through LEAF's simulated tracked hand
 * (LeafHandInteractor.get("right").trigger), so the UIKit button's own onTriggerUp fires.
 */
import {LeafHandInteractor} from "Leaf.lspkg/Interactors/interactor/LeafTwoHandInteractor"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {findSceneObjectByName, nextFrame, sleep, withTimeout} from "Leaf.lspkg/Utils/common/Utils"
import {HangulDeskCoachMain} from "../Scripts/HangulDeskCoachMain"
import {HangulDeskCoachStrokeRenderer} from "../Scripts/HangulDeskCoachStrokeRenderer"

export const TAG = "[HDC-LEAF]"

export function log(msg: string): void {
  print(TAG + " " + msg)
}

export function fmt(v: vec3): string {
  return "(" + v.x.toFixed(2) + "," + v.y.toFixed(2) + "," + v.z.toFixed(2) + ")"
}

export function getMain(): HangulDeskCoachMain {
  const root = findSceneObjectByName("HangulDeskCoachRoot")
  const main = root.getComponent(HangulDeskCoachMain.getTypeName()) as HangulDeskCoachMain
  if (!main) throw new Error("HangulDeskCoachMain component not found on HangulDeskCoachRoot")
  return main
}

export function getRenderer(): HangulDeskCoachStrokeRenderer {
  const box = findSceneObjectByName("LetterBox")
  const r = box.getComponent(HangulDeskCoachStrokeRenderer.getTypeName()) as HangulDeskCoachStrokeRenderer
  if (!r) throw new Error("HangulDeskCoachStrokeRenderer not found on LetterBox")
  return r
}

/** Child of LetterBox by exact name (Ribbon_i / StartDot_i are recreated per letter). */
export function letterBoxChild(name: string): SceneObject | null {
  const box = findSceneObjectByName("LetterBox")
  for (let i = 0; i < box.getChildrenCount(); i++) {
    const c = box.getChild(i)
    if (c.name === name) return c
  }
  return null
}

export function strokeNumberObj(i: number): SceneObject {
  return findSceneObjectByName("StrokeNumber_" + i)
}

export function strokeNumberText(i: number): string {
  const t = strokeNumberObj(i).getComponent("Component.Text") as Text
  return t ? t.text : ""
}

/** World-space AABB of a Ribbon_i mesh (null if no mesh yet). */
export function ribbonWorldAabb(i: number): {min: vec3; max: vec3} | null {
  const so = letterBoxChild("Ribbon_" + i)
  if (!so) return null
  const rmv = so.getComponent("Component.RenderMeshVisual") as RenderMeshVisual
  if (!rmv || !rmv.mesh) return null
  // RenderMesh.aabbMin/Max of a MeshBuilder mesh also spans the local origin, so bound the
  // actual vertex positions instead.
  const pos = rmv.mesh.extractVerticesForAttribute("position")
  if (!pos || pos.length < 3) return null
  const m = so.getTransform().getWorldTransform()
  let mn = new vec3(1e9, 1e9, 1e9)
  let mx = new vec3(-1e9, -1e9, -1e9)
  for (let k = 0; k + 2 < pos.length; k += 3) {
    const w = m.multiplyPoint(new vec3(pos[k], pos[k + 1], pos[k + 2]))
    mn = vec3.min(mn, w)
    mx = vec3.max(mx, w)
  }
  return {min: mn, max: mx}
}

/** Stroke polyline in world space (start..end), from the renderer's loaded letter. */
export function strokeWorldPoints(i: number): vec3[] {
  const r = getRenderer() as any
  const ribbons = r["ribbons"] as {points: number[][]}[]
  const box = findSceneObjectByName("LetterBox").getTransform()
  const wt = box.getWorldTransform()
  const out: vec3[] = []
  for (const p of ribbons[i].points) {
    // Same mapping as normToLetterBoxLocal: 10 cm box, u -> +x, v (down) -> +z
    out.push(wt.multiplyPoint(new vec3((p[0] - 0.5) * 10, 0, (p[1] - 0.5) * 10)))
  }
  return out
}

/** XZ containment with tolerance (cm). */
export function aabbContainsXZ(aabb: {min: vec3; max: vec3}, p: vec3, tol: number): boolean {
  return (
    p.x >= aabb.min.x - tol &&
    p.x <= aabb.max.x + tol &&
    p.z >= aabb.min.z - tol &&
    p.z <= aabb.max.z + tol
  )
}

export async function waitUntil(cond: () => boolean, timeoutMs: number, what: string): Promise<number> {
  const t0 = getTime()
  while (!cond()) {
    if ((getTime() - t0) * 1000 > timeoutMs) {
      throw new Error("Timed out after " + timeoutMs + "ms waiting for: " + what)
    }
    await nextFrame()
  }
  return (getTime() - t0) * 1000
}

/**
 * Real pinch on a named UIKit button: LEAF moves the simulated right hand to the button,
 * makes a pinch gesture and runs SIK hover -> select -> release on the button's Interactable.
 */
export async function pinch(buttonName: string): Promise<void> {
  const target = findInteractableByName(buttonName, undefined, true)
  if (!target) throw new Error('Interactable "' + buttonName + '" not found or not enabled')
  const hand = LeafHandInteractor.get("right")
  log("pinch " + buttonName + " via LeafHandInteractor(right) at " + fmt(target.getTransform().getWorldPosition()))
  await withTimeout(hand.trigger(target), 8000, 'Hand pinch on "' + buttonName + '" did not complete in 8s')
  await nextFrame()
}

/**
 * Records `probe()` every frame (with ms since start) until stop() is called. Start it BEFORE
 * a pinch: LEAF's simulated hand pinch takes ~2 s and the button fires part-way through it.
 */
export function startSampler<T>(probe: () => T): {stop: () => Promise<{ms: number; v: T}[]>} {
  const samples: {ms: number; v: T}[] = []
  const t0 = getTime()
  let running = true
  const loop = (async () => {
    while (running) {
      samples.push({ms: (getTime() - t0) * 1000, v: probe()})
      await nextFrame()
    }
  })()
  return {
    stop: async () => {
      running = false
      await loop
      return samples
    },
  }
}

export async function settle(ms: number = 300): Promise<void> {
  await sleep(ms)
}
