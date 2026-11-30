// HangulDeskCoachControlRowUI.ts — standing control row: Next stroke / Replay / I wrote it.
// Passive view: renders the enabled/animating state pushed by HangulDeskCoachMain and reports intent
// through events. Legacy line: SpectaclesUIKit 2.0.0 + SpectaclesInteractionKit 2.0.0 (theme SnapOS3).

import {Button} from "SpectaclesUIKit.lspkg/Scripts/Components/Button/Button"
import {addContentToElement} from "SpectaclesUIKit.lspkg/Scripts/Components/Content/ElementContentFactory"
import {FlexLayout} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexItem} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexDirection, FlexJustify, FlexAlign} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import Event, {PublicApi} from "SpectaclesInteractionKit.lspkg/Utils/Event"
import {RoundedRectangle} from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {LAYER_Z, UI_COLORS, createLightBacking, findOrCreateChild, setLocalZ} from "./UIKitHelpers"

const BUTTON_W = 5
const BUTTON_H = 4
const GAP = 1
const MARGIN = 1
const BUTTON_COUNT = 3
const ROW_W = BUTTON_COUNT * BUTTON_W + (BUTTON_COUNT - 1) * GAP + 2 * MARGIN // 19 cm
const ROW_H = BUTTON_H + 2 * MARGIN // 6 cm
const TEXT_SIZE = 30
const ICON_SIZE = 1.3
// "I wrote it" accent: a mint plate behind the button, shown only when it is enabled.
const GLOW_PAD = 0.35
// Secondary buttons are light grey: dark labels/icons read on them (theme default is white on light).
const LABEL_DARK = new vec4(0.2, 0.2, 0.2, 1)
const LABEL_INACTIVE = new vec4(0.45, 0.45, 0.45, 0.6)
const GLOW_COLOR = new vec4(0.45, 0.95, 0.7, 0.95)
const THEME = "SnapOS3"

@component
export class HangulDeskCoachControlRowUI extends BaseScriptComponent {
  private nextStrokeEvent = new Event<void>()
  public readonly onNextStroke: PublicApi<void> = this.nextStrokeEvent.publicApi()

  private replayEvent = new Event<void>()
  public readonly onReplay: PublicApi<void> = this.replayEvent.publicApi()

  private wroteItEvent = new Event<void>()
  public readonly onWroteIt: PublicApi<void> = this.wroteItEvent.publicApi()

  // Cached view state (applied whenever buttons exist).
  private animating = false
  private nextEnabled = true
  private replayEnabled = true
  private wroteItEnabled = false

  private nextButton: Button | null = null
  private replayButton: Button | null = null
  private wroteItButton: Button | null = null
  private wroteItGlow: SceneObject | null = null
  private labelTexts: Text[] = []

  onAwake(): void {
    this.build()
  }

  public setAnimating(animating: boolean): void {
    this.animating = animating
    this.applyState()
  }

  public setNextEnabled(enabled: boolean): void {
    this.nextEnabled = enabled
    this.applyState()
  }

  public setReplayEnabled(enabled: boolean): void {
    this.replayEnabled = enabled
    this.applyState()
  }

  public setWroteItEnabled(enabled: boolean): void {
    this.wroteItEnabled = enabled
    this.applyState()
  }

  private isNextActive(): boolean {
    return this.nextEnabled && !this.animating
  }

  private isReplayActive(): boolean {
    return this.replayEnabled && !this.animating
  }

  private isWroteItActive(): boolean {
    return this.wroteItEnabled
  }

  private build(): void {
    const root = this.sceneObject

    const skipNextIcon = requireAsset("../Icons/skip_next.png") as Texture
    const replayIcon = requireAsset("../Icons/replay.png") as Texture
    const checkIcon = requireAsset("../Icons/check.png") as Texture
    if (!skipNextIcon || !replayIcon || !checkIcon) {
      print("[HangulDeskCoachControlRowUI] missing icon texture; building text-only labels")
    }

    // Layer 0: faint backing plate.
    createLightBacking(root, new vec2(ROW_W, ROW_H), 0.6)

    // Layer 1: content row (+Z once; Flex keeps Z for its children).
    const content = findOrCreateChild(root, "Content")
    setLocalZ(content, LAYER_Z)
    const flex = content.createComponent(FlexLayout.getTypeName()) as FlexLayout
    flex.direction = FlexDirection.Row
    flex.justifyContent = FlexJustify.Center
    flex.alignItems = FlexAlign.Center
    flex.width = ROW_W
    flex.height = ROW_H
    flex.gap = GAP
    flex.paddingTop = MARGIN
    flex.paddingRight = MARGIN
    flex.paddingBottom = MARGIN
    flex.paddingLeft = MARGIN

    this.nextButton = this.createButton(content, "NextStrokeButton", "Next stroke", skipNextIcon, "Secondary", () => {
      if (this.isNextActive()) {
        this.nextStrokeEvent.invoke()
      }
    })
    this.replayButton = this.createButton(content, "ReplayButton", "Replay", replayIcon, "Secondary", () => {
      if (this.isReplayActive()) {
        this.replayEvent.invoke()
      }
    })
    this.wroteItButton = this.createButton(content, "IWroteItButton", "I wrote it", checkIcon, "Primary", () => {
      if (this.isWroteItActive()) {
        this.wroteItEvent.invoke()
      }
    })

    // "I wrote it" glow plate: sibling under Content-less host so Flex never manages it.
    const wroteHost = this.wroteItButton.getSceneObject()
    const glowObj = findOrCreateChild(wroteHost, "WroteItGlow")
    glowObj.getTransform().setLocalPosition(new vec3(0, 0, -0.05))
    const glow = glowObj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
    glow.size = new vec2(BUTTON_W + 2 * GLOW_PAD, BUTTON_H + 2 * GLOW_PAD)
    glow.cornerRadius = 0.6
    glow.backgroundColor = GLOW_COLOR
    glow.initialize()
    this.wroteItGlow = glowObj

    // Labels must stay on one line: ElementContent creates its Text with Wrap; switch to Shrink
    // once the content has built its children (next frame).
    const fit = this.createEvent("DelayedCallbackEvent") as DelayedCallbackEvent
    fit.bind(() => this.fitLabels(content))
    fit.reset(0)

    this.applyState()
    print("[HangulDeskCoachControlRowUI] built control row " + ROW_W + "x" + ROW_H + " cm")
  }

  private createButton(
    parent: SceneObject,
    name: string,
    label: string,
    icon: Texture | null,
    style: string,
    onTrigger: () => void
  ): Button {
    const host = findOrCreateChild(parent, name)

    const item = host.createComponent(FlexItem.getTypeName()) as FlexItem
    item.overrideWidth = BUTTON_W
    item.overrideHeight = BUTTON_H

    const button = host.createComponent(Button.getTypeName()) as Button
    button.setVariant({theme: THEME, shape: "Rectangle", style: style})
    button.size = new vec3(BUTTON_W, BUTTON_H, 1)
    button.initialize()

    // Label under the icon so the whole 5 cm width is available to the words.
    const config: {text: string; textSize: number; leadingIcon?: Texture; iconLayout?: string; spacing?: number} = {
      text: label,
      textSize: TEXT_SIZE,
      spacing: 0.15
    }
    if (icon) {
      config.leadingIcon = icon
      config.iconLayout = "top"
    }
    const content = addContentToElement(host, config)
    content.leadingIconSize = ICON_SIZE
    content.padding = {top: 0.3, right: 0.2, bottom: 0.3, left: 0.2}
    if (style === "Secondary") {
      const c = content as any
      c["_useThemeColors"] = false
      c["_defaultTextColor"] = LABEL_DARK
      c["_hoveredTextColor"] = LABEL_DARK
      c["_triggeredTextColor"] = LABEL_DARK
      c["_inactiveTextColor"] = LABEL_INACTIVE
      c["_defaultIconTint"] = LABEL_DARK
      c["_hoveredIconTint"] = LABEL_DARK
      c["_triggeredIconTint"] = LABEL_DARK
      c["_inactiveIconTint"] = LABEL_INACTIVE
      content.markColorsDirty()
    }

    button.onTriggerUp.add(() => onTrigger())
    return button
  }

  private fitLabels(root: SceneObject): void {
    const texts = root.getComponents("Component.Text") as Text[]
    for (const t of texts) {
      t.horizontalOverflow = HorizontalOverflow.Shrink
      this.labelTexts.push(t)
    }
    const n = root.getChildrenCount()
    for (let i = 0; i < n; i++) {
      this.fitLabels(root.getChild(i))
    }
  }

  private applyState(): void {
    if (this.nextButton) {
      this.nextButton.inactive = !this.isNextActive()
    }
    if (this.replayButton) {
      this.replayButton.inactive = !this.isReplayActive()
    }
    if (this.wroteItButton) {
      this.wroteItButton.inactive = !this.isWroteItActive()
    }
    if (this.wroteItGlow) {
      this.wroteItGlow.enabled = this.isWroteItActive()
    }
  }
}
