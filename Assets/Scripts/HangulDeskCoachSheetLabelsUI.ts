// HangulDeskCoachSheetLabelsUI.ts — passive labels lying flat on the paper sheet.
//
// Sits on the scene-authored "SoundHint" root. Also drives the sibling "StrokeNumbers"
// pool root (4 small amber number labels). No backing plate: the sheet is the backing.
// Passive view: renders what is pushed, emits no events, holds no domain state.

import {UI_COLORS, LAYER_Z, createLabel, findDirectChild, findSceneObjectByName, applyFontRecursive} from "./UIKitHelpers"

const STROKE_SLOT_COUNT = 4

@component
export class HangulDeskCoachSheetLabelsUI extends BaseScriptComponent {
  @input
  @allowUndefined
  strokeNumbersRoot: SceneObject

  @input
  @allowUndefined
  hangulFont: Font

  private soundHintText: Text | null = null
  private strokeObjs: SceneObject[] = []
  private strokeTexts: Text[] = []

  // Cached pushed state (applied whenever the build happens).
  private pendingSoundHint = ""

  onAwake(): void {
    this.build()
  }

  // ---------- Public API ----------

  public setSoundHint(text: string): void {
    this.pendingSoundHint = text ?? ""
    if (this.soundHintText) {
      this.soundHintText.text = this.pendingSoundHint
    }
  }

  public showStrokeNumber(slot: number, label: string, worldPos: vec3): void {
    if (!this.isValidSlot(slot)) {
      return
    }
    const obj = this.strokeObjs[slot]
    const text = this.strokeTexts[slot]
    text.text = label ?? ""
    const t = obj.getTransform()
    // Keep the pool root's orientation (flat, readable); only move the position,
    // lifted LAYER_Z along the sheet's up (root local +Z) so it never z-fights the paper.
    t.setLocalRotation(quat.quatIdentity())
    const parent = obj.getParent()
    let lifted = worldPos
    if (parent) {
      const up = parent.getTransform().getWorldTransform().multiplyDirection(new vec3(0, 0, 1)).normalize()
      lifted = worldPos.add(up.uniformScale(LAYER_Z))
    }
    t.setWorldPosition(lifted)
    obj.enabled = true
  }

  public hideStrokeNumber(slot: number): void {
    if (!this.isValidSlot(slot)) {
      return
    }
    this.strokeObjs[slot].enabled = false
  }

  public hideAllStrokeNumbers(): void {
    for (const obj of this.strokeObjs) {
      obj.enabled = false
    }
  }

  // ---------- Build ----------

  private build(): void {
    const root = this.getSceneObject()
    const font = this.hangulFont ?? null

    // Sound hint label (12 x 2 cm), LAYER_Z above the sheet.
    this.soundHintText = this.getOrCreateLabel(root, "SoundHintText", this.pendingSoundHint, 38, UI_COLORS.text, new vec2(12, 2), font)
    this.placeAtLayer(this.soundHintText.getSceneObject(), 0, 0)

    // Stroke number pool on the sibling root.
    let poolRoot: SceneObject | null = this.strokeNumbersRoot ?? null
    if (!poolRoot) {
      poolRoot = findSceneObjectByName("StrokeNumbers")
    }
    if (!poolRoot) {
      print("[HangulDeskCoachSheetLabelsUI] StrokeNumbers root not found; stroke numbers disabled (no-ops).")
    } else {
      for (let i = 0; i < STROKE_SLOT_COUNT; i++) {
        const text = this.getOrCreateLabel(poolRoot, "StrokeNumber_" + i, "", 40, UI_COLORS.amber, new vec2(1.2, 1.2), font)
        const obj = text.getSceneObject()
        this.placeAtLayer(obj, 0, 0)
        obj.enabled = false
        this.strokeObjs.push(obj)
        this.strokeTexts.push(text)
      }
    }

    if (font) {
      applyFontRecursive(this.soundHintText.getSceneObject(), font)
      for (const obj of this.strokeObjs) {
        applyFontRecursive(obj, font)
      }
    }

    print("[HangulDeskCoachSheetLabelsUI] built (soundHint + " + this.strokeObjs.length + " stroke slots)")
  }

  /** Reuse a scene-authored child's Text if present, else create via createLabel. */
  private getOrCreateLabel(
    parent: SceneObject,
    name: string,
    text: string,
    fontSize: number,
    color: vec4,
    rectSize: vec2,
    font: Font | null
  ): Text {
    const existing = findDirectChild(parent, name)
    if (existing) {
      const t = existing.getComponent("Component.Text") as Text
      if (t) {
        t.text = text
        t.size = fontSize
        t.textFill.color = color
        t.depthTest = true
        if (font) {
          t.font = font
        }
        return t
      }
    }
    return createLabel(parent, name, text, fontSize, color, rectSize, font)
  }

  private placeAtLayer(obj: SceneObject, x: number, y: number): void {
    const t = obj.getTransform()
    t.setLocalPosition(new vec3(x, y, LAYER_Z))
    t.setLocalRotation(quat.quatIdentity())
  }

  private isValidSlot(slot: number): boolean {
    if (this.strokeObjs.length === 0) {
      return false // pool root missing: documented no-op
    }
    if (!Number.isInteger(slot) || slot < 0 || slot >= this.strokeObjs.length) {
      print("[HangulDeskCoachSheetLabelsUI] stroke slot out of range: " + slot)
      return false
    }
    return true
  }
}
