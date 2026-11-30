export const RESOURCE_IDS = ["food", "timber", "stone", "iron", "gold"] as const;
export type ResourceId = (typeof RESOURCE_IDS)[number];
export type ResourceAmounts = Record<ResourceId, number>;

export const BUILDING_IDS = ["keep", "farmstead", "timber-yard", "stone-quarry", "iron-mine", "barracks", "academy"] as const;
export type BuildingId = (typeof BUILDING_IDS)[number];
export const RESEARCH_IDS = ["agriculture", "forestry", "stonework", "metallurgy", "military-doctrine"] as const;
export type ResearchId = (typeof RESEARCH_IDS)[number];
export const TROOP_IDS = ["infantry", "ranged", "cavalry", "siege"] as const;
export type TroopId = (typeof TROOP_IDS)[number];
export type TroopCounts = Record<TroopId, number>;
export type ResearchLevels = Record<ResearchId, number>;
export type FormationId = "balanced-line" | "defensive-phalanx" | "breakthrough-wedge";
export type BattleMode = "drill" | "field";
export type BattleWinner = "attacker" | "defender" | "draw";
export type RivalArchetype = "balanced" | "warlord" | "scholar" | "sentinel";
export type RivalActivityCategory = "economy" | "research" | "military" | "planning";

export interface BuildingInstance { id: string; definitionId: BuildingId; level: number; }
export interface ConstructionJob {
  id: string; buildingId: string; targetLevel: number; startedAt: number; completesAt: number;
  durationMs: number; cost: Partial<ResourceAmounts>;
}
export interface ResearchJob {
  id: string; researchId: ResearchId; targetLevel: number; startedAt: number; completesAt: number;
  durationMs: number; cost: Partial<ResourceAmounts>;
}
export interface TrainingJob {
  id: string; troopId: TroopId; quantity: number; batchCapacitySnapshot: number;
  startedAt: number; completesAt: number; durationMs: number; cost: Partial<ResourceAmounts>;
}
export interface BattleSideResult {
  initial: TroopCounts;
  survivors: TroopCounts;
  simulatedWounded: TroopCounts;
  simulatedDead: TroopCounts;
  settledWounded: TroopCounts;
  settledDead: TroopCounts;
}
export interface BattleReport {
  id: string;
  seed: number;
  mode: BattleMode;
  formation: FormationId;
  defenderFormation: FormationId;
  occurredAt: number;
  winner: BattleWinner;
  rounds: number;
  attackerDamage: number;
  defenderDamage: number;
  attacker: BattleSideResult;
  defender: BattleSideResult;
  timeline: string[];
}

export interface RivalActivity {
  occurredAt: number;
  category: RivalActivityCategory;
  text: string;
}
export interface RivalKingdom {
  id: string;
  name: string;
  ruler: string;
  motto: string;
  archetype: RivalArchetype;
  seed: number;
  decisionSequence: number;
  lastSimulatedAt: number;
  nextThinkAt: number;
  resources: ResourceAmounts;
  capacities: ResourceAmounts;
  productionRemainder: Record<ResourceId, number>;
  buildings: BuildingInstance[];
  construction: ConstructionJob | null;
  researchLevels: ResearchLevels;
  researchJob: ResearchJob | null;
  troops: TroopCounts;
  woundedTroops: TroopCounts;
  trainingJob: TrainingJob | null;
  activityLog: RivalActivity[];
}

export interface GameState {
  schemaVersion: 4;
  player: { id: string; name: string; createdAt: number };
  resources: ResourceAmounts;
  capacities: ResourceAmounts;
  productionRemainder: Record<ResourceId, number>;
  buildings: BuildingInstance[];
  construction: ConstructionJob | null;
  researchLevels: ResearchLevels;
  researchJob: ResearchJob | null;
  troops: TroopCounts;
  woundedTroops: TroopCounts;
  trainingJob: TrainingJob | null;
  battleSequence: number;
  battleReports: BattleReport[];
  rivals: RivalKingdom[];
  lastSimulatedAt: number;
  lastSavedAt: number;
}

export interface BuildingDefinition {
  id: BuildingId; name: string; category: string; description: string;
  initialLevel: number; maxLevel: number; baseDurationMs: number; baseCost: Partial<ResourceAmounts>;
  production?: Partial<ResourceAmounts>;
  mapPosition: { x: number; y: number }; mapSize: "large" | "normal"; color: string; symbol: string;
}
export interface ResearchDefinition {
  id: ResearchId; name: string; category: string; description: string; maxLevel: number;
  requiredAcademyLevel: number; baseDurationMs: number; baseCost: Partial<ResourceAmounts>;
  productionResource?: ResourceId; productionBonusPercent?: number; trainingSpeedBonusPercent?: number;
}
export interface TroopDefinition {
  id: TroopId; name: string; category: string; description: string;
  baseDurationMs: number; costPerUnit: Partial<ResourceAmounts>; symbol: string;
}
export interface UpgradeQuote { targetLevel: number; durationMs: number; cost: Partial<ResourceAmounts>; }
export interface ResearchQuote { targetLevel: number; durationMs: number; cost: Partial<ResourceAmounts>; }
export interface TrainingQuote { quantity: number; batchCapacity: number; durationMs: number; cost: Partial<ResourceAmounts>; }
export type UpgradeResult = { ok: true; state: GameState; quote: UpgradeQuote } | { ok: false; state: GameState; reason: string };
export type ResearchResult = { ok: true; state: GameState; quote: ResearchQuote } | { ok: false; state: GameState; reason: string };
export type TrainingResult = { ok: true; state: GameState; quote: TrainingQuote } | { ok: false; state: GameState; reason: string };
export type BattleResult = { ok: true; state: GameState; report: BattleReport } | { ok: false; state: GameState; reason: string };
export interface AdvanceResult {
  state: GameState; completedBuildingNames: string[]; completedResearchNames: string[];
  completedTrainingNames: string[]; offlineMs: number; clockRollback: boolean; catchupCapped: boolean;
  rivalDecisions: number;
}
