export const RESOURCE_IDS = ["food", "timber", "stone", "iron", "gold"] as const;
export type ResourceId = (typeof RESOURCE_IDS)[number];
export type ResourceAmounts = Record<ResourceId, number>;

export const BUILDING_IDS = [
  "keep",
  "farmstead",
  "timber-yard",
  "stone-quarry",
  "iron-mine",
  "barracks",
  "academy",
] as const;
export type BuildingId = (typeof BUILDING_IDS)[number];

export interface BuildingInstance {
  id: string;
  definitionId: BuildingId;
  level: number;
}

export interface ConstructionJob {
  id: string;
  buildingId: string;
  targetLevel: number;
  startedAt: number;
  completesAt: number;
  durationMs: number;
  cost: Partial<ResourceAmounts>;
}

export interface GameState {
  schemaVersion: 1;
  player: {
    id: string;
    name: string;
    createdAt: number;
  };
  resources: ResourceAmounts;
  capacities: ResourceAmounts;
  productionRemainder: Record<ResourceId, number>;
  buildings: BuildingInstance[];
  construction: ConstructionJob | null;
  lastSimulatedAt: number;
  lastSavedAt: number;
}

export interface BuildingDefinition {
  id: BuildingId;
  name: string;
  category: string;
  description: string;
  initialLevel: number;
  maxLevel: number;
  baseDurationMs: number;
  baseCost: Partial<ResourceAmounts>;
  production?: Partial<ResourceAmounts>;
  mapPosition: { x: number; y: number };
  mapSize: "large" | "normal";
  color: string;
  symbol: string;
}

export interface UpgradeQuote {
  targetLevel: number;
  durationMs: number;
  cost: Partial<ResourceAmounts>;
}

export type UpgradeResult =
  | { ok: true; state: GameState; quote: UpgradeQuote }
  | { ok: false; state: GameState; reason: string };

export interface AdvanceResult {
  state: GameState;
  completedBuildingNames: string[];
  offlineMs: number;
  clockRollback: boolean;
  catchupCapped: boolean;
}
