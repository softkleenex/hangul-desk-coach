// HangulDeskCoachControlRowUI.ts — standing control row: Next stroke / Replay / I wrote it.
// Passive view: renders the enabled/animating state pushed by HangulDeskCoachMain and reports intent
// through events. Legacy line: SpectaclesUIKit 2.0.0 + SpectaclesInteractionKit 2.0.0 (theme SnapOS3).

import {Button} from "SpectaclesUIKit.lspkg/Scripts/Components/Button/Button"
import {addContentToElement} from "SpectaclesUIKit.lspkg/Scripts/Components/Content/ElementContentFactory"
import {FlexLayout} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexItem} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexDirection, FlexJustify, FlexAlign} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import Event, {PublicApi} from "SpectaclesInteractionKit.lspkg/Utils/Event"
import {LAYER_Z, createLightBacking, findOrCreateChild, setLocalZ} from "./UIKitHelpers"

const BUTTON_W = 5
const BUTTON_H = 4
const GAP = 1
const MARGIN = 1
const BUTTON_COUNT = 3
const ROW_W = BUTTON_COUNT * BUTTON_W + (BUTTON_COUNT - 1) * GAP + 2 * MARGIN // 19 cm
const ROW_H = BUTTON_H + 2 * MARGIN // 6 cm
const TEXT_SIZE = 34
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

    const config: {text: string; textSize: number; leadingIcon?: Texture} = {text: label, textSize: TEXT_SIZE}
    if (icon) {
      config.leadingIcon = icon
    }
    addContentToElement(host, config)

    button.onTriggerUp.add(() => onTrigger())
    return button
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
  }
}
