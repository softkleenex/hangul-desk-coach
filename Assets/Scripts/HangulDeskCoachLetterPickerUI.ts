/**
 * HangulDeskCoachLetterPickerUI.ts
 * Owns: the 2x4 consonant picker grid on the "LetterPicker" surface (cells LetterCell_0..7).
 * Expects: to sit on the scene-authored "LetterPicker" root; HangulDeskCoachMain pushes state via setters.
 * Must not: hold domain state (passive view) — renders what is pushed, reports intent via onLetterSelected.
 *
 * Installed line: SpectaclesUIKit 2.0.0 + SpectaclesInteractionKit 2.0.0 (theme "SnapOS3").
 */

import {Button} from "SpectaclesUIKit.lspkg/Scripts/Components/Button/Button"
import {addContentToElement} from "SpectaclesUIKit.lspkg/Scripts/Components/Content/ElementContentFactory"
import {ElementContent} from "SpectaclesUIKit.lspkg/Scripts/Components/Content/ElementContent"
import {GridLayout} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Grid/GridLayout"
import {GridItem} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Grid/GridItem"
import {GridAlign} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Grid/GridTypes"
import Event, {PublicApi} from "SpectaclesInteractionKit.lspkg/Utils/Event"
import {LAYER_Z, applyFontRecursive, createLightBacking, findOrCreateChild, setLocalZ} from "./UIKitHelpers"

const CELL_COUNT = 8
const COLUMNS = 2
const ROWS = 4
const CELL_CM = 4
const GAP_CM = 0.5
const MARGIN_CM = 1
const GRID_W = COLUMNS * CELL_CM + (COLUMNS - 1) * GAP_CM // 8.5
const GRID_H = ROWS * CELL_CM + (ROWS - 1) * GAP_CM // 17.5
const LETTER_TEXT_SIZE = 96
// Readable on the light cells: dark grey glyphs (#555), darker on hover/press,
// and a dark-green check mark (theme default tints are white on white).
const GLYPH_COLOR = new vec4(0.333, 0.333, 0.333, 1)
const GLYPH_HOVER_COLOR = new vec4(0.2, 0.2, 0.2, 1)
const GLYPH_INACTIVE_COLOR = new vec4(0.333, 0.333, 0.333, 0.45)
const CHECK_TINT = new vec4(0.1, 0.55, 0.3, 1)
const DEFAULT_LETTERS = ["ㄱ", "ㄴ", "ㄷ", "ㄹ", "ㅁ", "ㅂ", "ㅅ", "ㅇ"]

type Cell = {
  obj: SceneObject
  button: Button
  content: ElementContent
}

@component
export class HangulDeskCoachLetterPickerUI extends BaseScriptComponent {
  @input
  @allowUndefined
  hangulFont: Font

  private onLetterSelectedEvent = new Event<{index: number; char: string}>()
  public readonly onLetterSelected: PublicApi<{index: number; char: string}> =
    this.onLetterSelectedEvent.publicApi()

  // Cached pushed state (applied whenever set and at the end of the build).
  private letters: string[] = DEFAULT_LETTERS.slice()
  private currentIndex: number = -1
  private completed: boolean[] = new Array(CELL_COUNT).fill(false)
  private interactable: boolean = true

  private cells: Cell[] = []
  private built: boolean = false
  private checkIcon: Texture | null = null
  private markerRefresh: DelayedCallbackEvent | null = null

  onAwake(): void {
    this.build()
  }

  // ─── Public API ──────────────────────────────────────────────────────

  public setLetters(chars: string[]): void {
    this.letters = (chars ?? []).slice(0, CELL_COUNT)
    this.applyAll()
  }

  public setCurrent(index: number): void {
    this.currentIndex = index
    this.applyCurrentMarker()
  }

  public setCompleted(index: number, done: boolean): void {
    if (index < 0 || index >= CELL_COUNT) {
      return
    }
    this.completed[index] = done
    this.applyCompleted(index)
  }

  public setInteractable(enabled: boolean): void {
    this.interactable = enabled
    this.applyAll()
  }

  // ─── Build ───────────────────────────────────────────────────────────

  private build(): void {
    const root = this.getSceneObject()

    try {
      this.checkIcon = requireAsset("../Icons/check_circle.png") as Texture
    } catch (e) {
      print("[HangulDeskCoachLetterPickerUI] check_circle icon missing: " + e)
      this.checkIcon = null
    }

    createLightBacking(root, new vec2(GRID_W + 2 * MARGIN_CM, GRID_H + 2 * MARGIN_CM), 0.8)

    const content = findOrCreateChild(root, "Content")
    setLocalZ(content, LAYER_Z)

    const grid = content.createComponent(GridLayout.getTypeName()) as GridLayout
    if (!grid) {
      print("[HangulDeskCoachLetterPickerUI] failed to create GridLayout")
      return
    }
    grid.width = GRID_W
    grid.height = GRID_H
    grid.templateColumns = `${CELL_CM}cm ${CELL_CM}cm`
    grid.templateRows = `${CELL_CM}cm ${CELL_CM}cm ${CELL_CM}cm ${CELL_CM}cm`
    grid.columnGap = GAP_CM
    grid.rowGap = GAP_CM
    grid.justifyItems = GridAlign.Center
    grid.alignItems = GridAlign.Center

    for (let i = 0; i < CELL_COUNT; i++) {
      const obj = findOrCreateChild(content, "LetterCell_" + i)

      const item = obj.createComponent(GridItem.getTypeName()) as GridItem
      item.overrideWidth = CELL_CM
      item.overrideHeight = CELL_CM
      // Explicit placement keeps cells fixed even when trailing cells are hidden.
      item.autoPlacement = false
      item.gridRow = Math.floor(i / COLUMNS)
      item.gridColumn = i % COLUMNS

      const button = obj.createComponent(Button.getTypeName()) as Button
      button.setVariant({theme: "SnapOS3", shape: "Rectangle", style: "Secondary"})
      button.setIsToggleable(true)
      button.size = new vec3(CELL_CM, CELL_CM, 1)
      button.initialize()

      const cellContent = addContentToElement(obj, {
        text: DEFAULT_LETTERS[i],
        textSize: LETTER_TEXT_SIZE
      })
      if (this.hangulFont) {
        ;(cellContent as any)["_font"] = this.hangulFont
      }
      this.applyReadableColors(cellContent)

      const index = i
      button.onTriggerUp.add(() => this.handleCellPinched(index))
      // A pinch flips the toggle; the marker is owned by setCurrent, so re-assert it.
      button.onValueChange.add(() => this.scheduleMarkerRefresh())

      this.cells.push({obj, button, content: cellContent})
    }

    this.markerRefresh = this.createEvent("DelayedCallbackEvent") as DelayedCallbackEvent
    this.markerRefresh.bind(() => this.applyCurrentMarker())

    this.built = true
    this.applyAll()
    print("[HangulDeskCoachLetterPickerUI] built " + CELL_COUNT + " letter cells")
  }

  /** Manual per-state colors (ElementContent private inputs; no public setters in UIKit 2.0.0). */
  private applyReadableColors(content: ElementContent): void {
    const c = content as any
    c["_useThemeColors"] = false
    c["_defaultTextColor"] = GLYPH_COLOR
    c["_hoveredTextColor"] = GLYPH_HOVER_COLOR
    c["_triggeredTextColor"] = GLYPH_HOVER_COLOR
    c["_inactiveTextColor"] = GLYPH_INACTIVE_COLOR
    c["_defaultIconTint"] = CHECK_TINT
    c["_hoveredIconTint"] = CHECK_TINT
    c["_triggeredIconTint"] = CHECK_TINT
    c["_inactiveIconTint"] = CHECK_TINT
    content.markColorsDirty()
  }

  // ─── Interaction ─────────────────────────────────────────────────────

  private handleCellPinched(index: number): void {
    this.scheduleMarkerRefresh()
    if (!this.interactable || index >= this.letters.length) {
      return
    }
    this.onLetterSelectedEvent.invoke({index, char: this.letters[index]})
  }

  private scheduleMarkerRefresh(): void {
    this.applyCurrentMarker()
    if (this.markerRefresh) {
      this.markerRefresh.reset(0)
    }
  }

  // ─── Apply cached state ──────────────────────────────────────────────

  private applyAll(): void {
    if (!this.built) {
      return
    }
    for (let i = 0; i < this.cells.length; i++) {
      const cell = this.cells[i]
      const visible = i < this.letters.length
      cell.obj.enabled = visible
      if (!visible) {
        continue
      }
      cell.content.text = this.letters[i]
      cell.button.inactive = !this.interactable
      this.applyCompleted(i)
    }
    this.applyCurrentMarker()
    if (this.hangulFont) {
      applyFontRecursive(this.getSceneObject(), this.hangulFont)
    }
  }

  private applyCurrentMarker(): void {
    if (!this.built) {
      return
    }
    for (let i = 0; i < this.cells.length; i++) {
      const want = i === this.currentIndex && i < this.letters.length
      if (this.cells[i].button.isOn !== want) {
        this.cells[i].button.isOn = want
      }
    }
  }

  private applyCompleted(index: number): void {
    if (!this.built || index >= this.cells.length) {
      return
    }
    const content = this.cells[index].content
    const want = this.completed[index] && this.checkIcon ? this.checkIcon : null
    if (content.trailingIcon !== want) {
      content.trailingIcon = want
    }
  }
}
