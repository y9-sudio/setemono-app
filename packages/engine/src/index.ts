export { deriveSeed, Rng, type RngState } from "./core/rng";
export {
  createInitialState,
  isBorn,
  type GameState,
  type IndicatorValues,
  type LayerState,
  type ProtagonistState,
  type RegionState,
} from "./core/state";
export {
  SimulationInputError,
  type LifeEventRule,
  type SimulationContext,
  type WorldData,
} from "./core/context";
export type { FiredEvent } from "./core/interrupts";
export { runTurn, type TurnResult, type YearLog } from "./core/turn";
export {
  createSaveData,
  ENGINE_VERSION,
  runSimulation,
  SaveCompatibilityError,
  simulateFromSave,
  type SimulationInput,
  type SimulationOptions,
  type YearRecord,
} from "./core/simulation";
export type { MajorityComparison } from "./life/majority";
export { NO_PLUGINS, type EnginePlugin } from "./plugins";
