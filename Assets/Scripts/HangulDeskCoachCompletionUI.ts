// HangulDeskCoachCompletionUI.ts — passive completion banner ("CompletionMessage" surface).
//
// Legacy line: SpectaclesUIKit 2.0.0 + SpectaclesInteractionKit 2.0.0, via project-local ./UIKitHelpers.
// Structure: root (this script) → "Panel" (the one toggled host)
//   → "Backing" (light rounded rect, Z=0)
//   → "Content" (+LAYER_Z, FlexLayout row)
//       → "CompletionIcon" (Image, FlexItem 2.5x2.5)
//       → "CompletionTextColumn" (FlexItem + FlexLayout column)
//           → "CompletionTitle" / "CompletionSubtitle" (Component.Text + FlexItem)
// Text in Flex: the package TextHandler (priority 70) writes the allocated size into the Text's
// layoutRect (not localScale), so Text children get a FlexItem with explicit override sizes.
// Passive view: renders what is pushed, emits no events.

import {FlexItem} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexLayout} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexAlign, FlexDirection, FlexJustify} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {IMAGE_MATERIAL_ASSET} from "SpectaclesUIKit.lspkg/Scripts/Utility/Assets"
import {
  LAYER_Z,
  applyFontRecursive,
  createLabel,
  createLightBacking,
  findOrCreateChild,
  setLocalZ
} from "./UIKitHelpers"

// Compact card that sits between the letter box and the button row (never over the strokes).
const PANEL_SIZE = new vec2(12, 3.2)
const PANEL_RADIUS = 0.5
const PADDING = 0.6
const GAP = 0.6
const ICON_SIZE = 1.8
const TEXT_COLUMN_W = PANEL_SIZE.x - PADDING * 2 - ICON_SIZE - GAP // 9.1 cm
const TITLE_H = 1.3
const SUBTITLE_H = 0.9
// Dark text on a near-opaque cream card (title was white on white).
const CARD_FILL = new vec4(0.99, 0.97, 0.92, 0.96)
const TITLE_COLOR = new vec4(0.2, 0.2, 0.2, 1)
const SUBTITLE_COLOR = new vec4(0.1, 0.5, 0.28, 1)
const TEXT_COLUMN_H = TITLE_H + SUBTITLE_H + 0.2

@component
export class HangulDeskCoachCompletionUI extends BaseScriptComponent {
  @input
  @allowUndefined
  @hint("Optional font with Hangul coverage; applied to title and subtitle when set.")
  hangulFont: Font

  private panel: SceneObject | null = null
  private rowLayout: FlexLayout | null = null
  private columnLayout: FlexLayout | null = null
  private titleText: Text | null = null
  private subtitleText: Text | null = null

  // Cached pushed state (safe to call setters before/after build).
  private shown = false
  private title = ""
  private subtitle = ""

  onAwake(): void {
    this.build()
  }

  /** Set texts and reveal the banner. */
  public showCompletion(title: string, subtitle: string): void {
    this.title = title ?? ""
    this.subtitle = subtitle ?? ""
    this.shown = true
    this.applyState()
  }

  /** Hide the banner (root stays enabled so calls keep arriving). */
  public hideCompletion(): void {
    this.shown = false
    this.applyState()
  }

  public isShown(): boolean {
    return this.shown
  }

  private build(): void {
    const root = this.getSceneObject()
    const panel = findOrCreateChild(root, "Panel")
    this.panel = panel

    const card = createLightBacking(panel, PANEL_SIZE, PANEL_RADIUS)
    card.backgroundColor = CARD_FILL

    const content = findOrCreateChild(panel, "Content")
    setLocalZ(content, LAYER_Z)
    const row = content.createComponent(FlexLayout.getTypeName()) as FlexLayout
    row.direction = FlexDirection.Row
    row.justifyContent = FlexJustify.Center
    row.alignItems = FlexAlign.Center
    row.width = PANEL_SIZE.x
    row.height = PANEL_SIZE.y
    row.paddingLeft = PADDING
    row.paddingRight = PADDING
    row.paddingTop = PADDING * 0.5
    row.paddingBottom = PADDING * 0.5
    row.gap = GAP
    this.rowLayout = row

    // Icon (fails soft: banner still shows text if the texture is missing).
    const iconObj = findOrCreateChild(content, "CompletionIcon")
    let iconTex: Texture | null = null
    try {
      iconTex = requireAsset("../Icons/check_circle.png") as Texture
    } catch (e) {
      print("[HangulDeskCoachCompletionUI] check_circle icon missing; text-only banner: " + e)
    }
    if (iconTex) {
      const image = iconObj.createComponent("Component.Image") as Image
      image.mainMaterial = IMAGE_MATERIAL_ASSET.clone()
      image.mainPass.baseTex = iconTex
      image.mainPass.baseColor = SUBTITLE_COLOR
      image.stretchMode = StretchMode.Stretch
      iconObj.getTransform().setLocalScale(new vec3(ICON_SIZE, ICON_SIZE, 1))
      const iconItem = iconObj.createComponent(FlexItem.getTypeName()) as FlexItem
      iconItem.flexGrow = 0
      iconItem.flexShrink = 0
      iconItem.overrideWidth = ICON_SIZE
      iconItem.overrideHeight = ICON_SIZE
    } else {
      iconObj.enabled = false
    }

    // Text column: nested FlexLayout carried as a FlexItem of the row.
    const columnObj = findOrCreateChild(content, "CompletionTextColumn")
    const columnItem = columnObj.createComponent(FlexItem.getTypeName()) as FlexItem
    columnItem.flexGrow = 0
    columnItem.flexShrink = 1
    columnItem.overrideWidth = TEXT_COLUMN_W
    columnItem.overrideHeight = TEXT_COLUMN_H
    const column = columnObj.createComponent(FlexLayout.getTypeName()) as FlexLayout
    column.direction = FlexDirection.Column
    column.justifyContent = FlexJustify.Center
    column.alignItems = FlexAlign.Start
    column.width = TEXT_COLUMN_W
    column.height = TEXT_COLUMN_H
    column.gap = 0.2
    this.columnLayout = column

    const font = this.hangulFont ?? null
    this.titleText = createLabel(
      columnObj,
      "CompletionTitle",
      this.title,
      44,
      TITLE_COLOR,
      new vec2(TEXT_COLUMN_W, TITLE_H),
      font
    )
    this.subtitleText = createLabel(
      columnObj,
      "CompletionSubtitle",
      this.subtitle,
      32,
      SUBTITLE_COLOR,
      new vec2(TEXT_COLUMN_W, SUBTITLE_H),
      font
    )
    this.addTextItem(this.titleText, TITLE_H)
    this.addTextItem(this.subtitleText, SUBTITLE_H)

    column.refreshChildren()
    row.refreshChildren()

    applyFontRecursive(panel, font)
    this.applyState()
    print("[HangulDeskCoachCompletionUI] built (hidden=" + !this.shown + ")")
  }

  private addTextItem(text: Text, height: number): void {
    text.horizontalAlignment = HorizontalAlignment.Left
    const item = text.getSceneObject().createComponent(FlexItem.getTypeName()) as FlexItem
    item.flexGrow = 0
    item.flexShrink = 0
    item.overrideWidth = TEXT_COLUMN_W
    item.overrideHeight = height
  }

  private applyState(): void {
    if (!this.panel) {
      return
    }
    if (this.titleText) {
      this.titleText.text = this.title
    }
    if (this.subtitleText) {
      this.subtitleText.text = this.subtitle
    }
    this.panel.enabled = this.shown
    if (this.shown) {
      this.columnLayout?.markDirty()
      this.rowLayout?.markDirty()
    }
  }
}
