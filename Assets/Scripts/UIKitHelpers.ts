// UIKitHelpers.ts — project-local composition helpers for HangulDeskCoach UI modules.
//
// Authored for the installed legacy line: SpectaclesUIKit 2.0.0 + SpectaclesInteractionKit 2.0.0.
// This is NOT the checked-in UIKit 4.0 snapshot (its version gate failed: legacy packages,
// Lens Studio version unverified). Non-component module: plain functions + constants only.

import {setTextRect} from "SpectaclesUIKit.lspkg/Scripts/Utility/UIKitUtilities"
import {RoundedRectangle} from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"

/** Light palette for the additive display (theme: warm-white paper, cyan, amber, mint). */
export const UI_COLORS = {
  text: new vec4(0.96, 0.94, 0.9, 1), // warm white
  textDim: new vec4(0.75, 0.73, 0.7, 1),
  cyan: new vec4(0.55, 0.92, 1.0, 1),
  amber: new vec4(1.0, 0.8, 0.45, 1),
  mint: new vec4(0.6, 1.0, 0.75, 1),
  backingFill: new vec4(0.9, 0.9, 0.88, 0.08), // barely-there light fill (never relied on)
  backingBorder: new vec4(0.92, 0.92, 0.9, 0.45)
}

/** Depth step (cm) between stacked coplanar layers: backing at 0, content at +LAYER_Z. */
export const LAYER_Z = 0.1

/** Create a child SceneObject that inherits the parent's layer. */
export function createChild(parent: SceneObject, name: string): SceneObject {
  const obj = global.scene.createSceneObject(name)
  obj.layer = parent.layer
  obj.setParent(parent)
  return obj
}

/** Direct child by exact name, or null. */
export function findDirectChild(parent: SceneObject, name: string): SceneObject | null {
  const n = parent.getChildrenCount()
  for (let i = 0; i < n; i++) {
    const c = parent.getChild(i)
    if (c.name === name) {
      return c
    }
  }
  return null
}

/** Reuse a scene-authored child with this exact name, else create it (stable ASCII name). */
export function findOrCreateChild(parent: SceneObject, name: string): SceneObject {
  return findDirectChild(parent, name) ?? createChild(parent, name)
}

/** Depth-first search below `root` (inclusive) for an exact name. */
export function findDescendantByName(root: SceneObject, name: string): SceneObject | null {
  if (root.name === name) {
    return root
  }
  const n = root.getChildrenCount()
  for (let i = 0; i < n; i++) {
    const hit = findDescendantByName(root.getChild(i), name)
    if (hit) {
      return hit
    }
  }
  return null
}

/** Search the whole scene (all roots) for an exact name. */
export function findSceneObjectByName(name: string): SceneObject | null {
  const count = global.scene.getRootObjectsCount()
  for (let i = 0; i < count; i++) {
    const hit = findDescendantByName(global.scene.getRootObject(i), name)
    if (hit) {
      return hit
    }
  }
  return null
}

/** Set local Z only (keeps X/Y owned by Flex/Grid). */
export function setLocalZ(obj: SceneObject, z: number): void {
  const t = obj.getTransform()
  const p = t.getLocalPosition()
  t.setLocalPosition(new vec3(p.x, p.y, z))
}

/**
 * Faint light backing surface (border-led, near-transparent fill) on its own child at Z=0.
 * Has no FlexItem/GridItem, so a sibling layout never manages it.
 */
export function createLightBacking(parent: SceneObject, size: vec2, cornerRadius: number): RoundedRectangle {
  const obj = findOrCreateChild(parent, "Backing")
  setLocalZ(obj, 0)
  const rect = obj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
  rect.size = size
  rect.cornerRadius = cornerRadius
  rect.backgroundColor = UI_COLORS.backingFill
  rect.border = true
  rect.borderSize = 0.12
  rect.borderColor = UI_COLORS.backingBorder
  rect.initialize()
  return rect
}

/** Assign `font` to every Component.Text below `root` (inclusive). No-op when font is null. */
export function applyFontRecursive(root: SceneObject, font: Font | null | undefined): void {
  if (!font) {
    return
  }
  const texts = root.getComponents("Component.Text") as Text[]
  for (const t of texts) {
    t.font = font
  }
  const n = root.getChildrenCount()
  for (let i = 0; i < n; i++) {
    applyFontRecursive(root.getChild(i), font)
  }
}

/**
 * Plain world-space label (for passive, non-interactive text such as sheet labels).
 * Uses Component.Text directly so color and font are explicit; size is font units.
 */
export function createLabel(
  parent: SceneObject,
  name: string,
  text: string,
  fontSize: number,
  color: vec4,
  rectSize: vec2,
  font: Font | null | undefined
): Text {
  const obj = findOrCreateChild(parent, name)
  const label = obj.createComponent("Component.Text") as Text
  label.text = text
  label.size = fontSize
  label.horizontalAlignment = HorizontalAlignment.Center
  label.verticalAlignment = VerticalAlignment.Center
  label.horizontalOverflow = HorizontalOverflow.Shrink
  label.verticalOverflow = VerticalOverflow.Shrink
  label.textFill.color = color
  label.depthTest = true
  setTextRect(label, obj, rectSize.x, rectSize.y)
  if (font) {
    label.font = font
  }
  return label
}
