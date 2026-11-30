# HangulDeskCoach UI — shared doctrine (read first; authoritative for this run)

Project: <project>

## Installed packages (verified via ListInstalledPackagesTool + Cache declarations)
- **SpectaclesUIKit 2.0.0** (legacy name) and **SpectaclesInteractionKit 2.0.0** (legacy name, SIK).
- Lens Studio version: unknown. The checked-in UIKit 4.0 `UIKitHelpers.ts` snapshot FAILED its version gate
  and was NOT copied. `references/uikit-4.0.md` is the design contract, BUT this project is on the legacy
  line, so apply these translations (per `specs-package-renames`, never mix lines):
  - Import prefix is `SpectaclesUIKit.lspkg/Scripts/...` (NOT `UIKit.lspkg`), and
    `SpectaclesInteractionKit.lspkg/...` (NOT `InteractionKit.lspkg`).
  - Theme names are **"SnapOS3"** (and SnapOS2) — NOT "System3". Always `setVariant({theme: "SnapOS3", ...})`.
    SnapOS3 styles: `Prism`, `PrismGhost`, `Primary`, `Secondary`, `Ghost`; shapes `Rectangle`, `Capsule`, `Round`.
  - There is **no** `createChildSceneObjectWithParentLayer` and **no** `CanvasController` in 2.0.0.
    Use the project helper `createChild(parent, name)` and the Z-layer rule below.
- Declarations to consult (read-only, never edit): 
  `Cache/TypeScript/Src/Packages/SpectaclesUIKit.lspkg/Scripts/...`

## Confirmed symbols (2.0.0)
```ts
import {Button} from "SpectaclesUIKit.lspkg/Scripts/Components/Button/Button"
import {addContentToElement} from "SpectaclesUIKit.lspkg/Scripts/Components/Content/ElementContentFactory"
import {ElementContent} from "SpectaclesUIKit.lspkg/Scripts/Components/Content/ElementContent"
import {FlexLayout} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexItem} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexDirection, FlexJustify, FlexAlign} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {GridLayout} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Grid/GridLayout"
import {GridItem} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Grid/GridItem"
import {GridAlign} from "SpectaclesUIKit.lspkg/Scripts/Components/Layout2D/Grid/GridTypes"
import {RoundedRectangle} from "SpectaclesUIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {IMAGE_MATERIAL_ASSET} from "SpectaclesUIKit.lspkg/Scripts/Utility/Assets"   // package Image.mat (clone it)
import Event, {PublicApi} from "SpectaclesInteractionKit.lspkg/Utils/Event"
```
- `Button` (extends BaseButton → VisualElement → Element): `setVariant({theme, shape, style})` BEFORE `initialize()`;
  `size: vec3` (cm); `initialize()`; `inactive: boolean` (dims + disables interactable/collider; hover highlight is
  built into Button states); events `onTriggerUp: PublicApi<InteractorEvent>`, `onHoverEnter`, `onHoverExit`,
  `onInitialized` (ReplayEvent); toggle: `setIsToggleable(true)`, `isOn` get/set, `toggle(on)`.
- `addContentToElement(obj, {text?, leadingIcon?: Texture, trailingIcon?, iconLayout?, contentAlignment?, textSize?, spacing?, autoResize?, sizeOverride?: vec2}) → ElementContent`.
  Call it right AFTER `button.initialize()` on the same SceneObject. ElementContent public: `text` (get/set),
  `textSize` (font number ~28–48, NOT cm), `leadingIcon`/`trailingIcon` (Texture|null, settable any time),
  `leadingIconSize`, `trailingIconSize`, `opacity`. Its font is the private `_font` input (no public setter): to use
  a custom font set `(content as any)["_font"] = font` immediately after `addContentToElement` (before its OnStart
  builds the Text), and ALSO call `applyFontRecursive(buttonObj, font)` from a later moment if needed. Only when a
  font is supplied.
- `FlexLayout`: `direction`, `justifyContent`, `alignItems`, `width`, `height`, `gap`/`rowGap`/`columnGap`,
  `paddingTop/Right/Bottom/Left`, `refreshChildren()`, `markDirty()`. Only DIRECT children carrying a `FlexItem`
  are laid out (others, e.g. a Backing child, are ignored).
- `FlexItem` (extends LayoutItem2D): `overrideWidth`, `overrideHeight`, `flexGrow`, `flexShrink`, `alignSelf`, `margin*`.
- `GridLayout`: `templateColumns`/`templateRows` (CSS-like strings, e.g. `"4cm 4cm"` / `"1fr 1fr"`), `columnGap`,
  `rowGap`, `width`, `height`, `padding*`, `justifyItems`/`alignItems: GridAlign`. Children need `GridItem`
  (also LayoutItem2D: `overrideWidth`, `overrideHeight`). Check `Grid/GridLayout.ts` / `GridItem.ts` for anything else.
- `RoundedRectangle`: `size: vec2`, `cornerRadius`, `backgroundColor: vec4`, `border`, `borderSize`, `borderColor`, `initialize()`.

## Project helper (already written, compile-verified): `Assets/Scripts/UIKitHelpers.ts`
Import as `from "./UIKitHelpers"`. Do NOT edit it. Exports:
`UI_COLORS {text, textDim, cyan, amber, mint, backingFill, backingBorder}`, `LAYER_Z` (=0.1 cm),
`createChild(parent, name)`, `findDirectChild(parent, name)`, `findOrCreateChild(parent, name)`,
`findDescendantByName(root, name)`, `findSceneObjectByName(name)`, `setLocalZ(obj, z)`,
`createLightBacking(parent, size: vec2, cornerRadius) → RoundedRectangle` (child "Backing" at Z=0, faint light border),
`applyFontRecursive(root, font|null)`, `createLabel(parent, name, text, fontSize, color, rectSize: vec2, font|null) → Text`
(plain Component.Text, centered, Shrink overflow, depthTest on; for passive non-interactive labels).

## Structure every module follows
- The module's ScriptComponent sits on its **scene-authored surface root** (bootstrap-ui creates the root, positioned and
  rotated per spatial_layout, and attaches the script). Layout is in the root's local XY plane (+Z toward viewer).
- Root → `Backing` (createLightBacking, Z=0) + `Content` (findOrCreateChild, `setLocalZ(content, LAYER_Z)`) carrying the
  FlexLayout/GridLayout → item children (FlexItem/GridItem + Button). One +Z on the node that begins each stacked layer;
  do not stagger per nesting level. Button content already sits +0.02 above its own plate.
- Control/item hosts: `findOrCreateChild(content, "<StableAsciiName>")` — reuse a scene-authored child if one exists,
  else create it with EXACTLY the stable name (LEAF depends on these names). Never rename.
- **Build in `onAwake()`** (all onAwake run before any OnStart; HangulDeskCoachMain calls setters + subscribes to
  events in its OnStart). Call `button.initialize()` in the build, then wire `onTriggerUp` right after. Never defer
  wiring into an UpdateEvent retry loop.
- Every public setter must be safe whenever called: cache the requested state in fields and apply it to built
  components (apply cached state at the end of the build, too).
- Events: `private xEvent = new Event<T>(); public readonly x: PublicApi<T> = this.xEvent.publicApi()`.
- Passive view: hold no domain state beyond what is needed to render what was pushed.
- Hide a surface by toggling ONE host (`sceneObject.enabled` of the root's Content+Backing or the root's child host);
  never disable the root that carries the ScriptComponent if the module must keep receiving calls — disable a child
  host instead.
- `@input @allowUndefined hangulFont: Font` on every module that shows Hangul (FontSelector MCP tool is unavailable
  in this session, so no font asset is imported yet; when unset, the system default font is used and Hangul glyph
  coverage must be visually confirmed later). Apply when set.
- Icons: load inside a lifecycle method, never at module top level, with EXACTLY these paths (relative to
  Assets/Scripts/): `requireAsset("../Icons/skip_next.png") as Texture`, `"../Icons/replay.png"`, `"../Icons/check.png"`,
  `"../Icons/check_circle.png"`. No other icon paths exist.
- Text sizes are font numbers: buttons ~36–40, picker letters ~48 (largest), labels per module prompt.
- Additive display: light text/icons only (UI_COLORS), no dark fill relied on for visibility.
- Minimum button width 4 cm. Theme SnapOS3, button styles `Secondary` (default) / `Primary` (emphasis) / `Ghost`.
- Logging: `print("[<ClassName>] ...")` once on build complete; fail closed (print + return) if something required is missing.

## Theme
clean, minimal, flat, realistic scale; warm-white text, soft cyan active, light amber accents (start dot / numbers),
mint green for check marks; calm, focused, encouraging.
