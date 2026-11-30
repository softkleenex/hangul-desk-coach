import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {HdcC1StartSheetScenario} from "./HdcC1StartSheetScenario"
import {HdcC2NextStrokeScenario} from "./HdcC2NextStrokeScenario"
import {HdcC3ReplayScenario} from "./HdcC3ReplayScenario"
import {HdcC4PickMieumScenario} from "./HdcC4PickMieumScenario"
import {HdcC5WroteItScenario} from "./HdcC5WroteItScenario"
import {HdcIKReachScenario} from "./HdcIKReachScenario"
import {HdcVisualCompletionScenario} from "./HdcVisualCompletionScenario"

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    {id: "hdc-c1-start-sheet", typename: HdcC1StartSheetScenario.getTypeName()},
    {id: "hdc-c2-next-stroke", typename: HdcC2NextStrokeScenario.getTypeName()},
    {id: "hdc-c3-replay", typename: HdcC3ReplayScenario.getTypeName()},
    {id: "hdc-c4-pick-mieum", typename: HdcC4PickMieumScenario.getTypeName()},
    {id: "hdc-c5-wrote-it", typename: HdcC5WroteItScenario.getTypeName()},
    {id: "hdc-ik-reach", typename: HdcIKReachScenario.getTypeName()},
    {id: "hdc-visual-completion", typename: HdcVisualCompletionScenario.getTypeName()},
  ]
}
