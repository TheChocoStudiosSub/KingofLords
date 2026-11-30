import type { BuildingDefinition, BuildingId, GameState, ResourceAmounts, ResourceId, ResearchDefinition, ResearchId, TroopDefinition, TroopId } from "./model.ts";
import { createInitialRivals } from "./rivalSeeds.ts";

export const MAX_OFFLINE_MS = 7 * 24 * 60 * 60 * 1000;
export const HOUR_MS = 60 * 60 * 1000;
export const MAX_TROOP_STACK = 50_000;
export const MAX_BATTLE_ROUNDS = 32;
export const MAX_BATTLE_REPORTS = 25;
export const TRAINING_BATCH_PER_BARRACKS_LEVEL = 50;

export const RESOURCE_META: Record<ResourceId, { label: string; symbol: string; color: string }> = {
  food: { label: "Food", symbol: "✦", color: "#b6c86b" },
  timber: { label: "Timber", symbol: "▥", color: "#c58b55" },
  stone: { label: "Stone", symbol: "◆", color: "#a9b4b7" },
  iron: { label: "Iron", symbol: "⬟", color: "#83a7b8" },
  gold: { label: "Gold", symbol: "◈", color: "#e5c06e" },
};

export const BUILDINGS: Record<BuildingId, BuildingDefinition> = {
  keep: { id: "keep", name: "Keep", category: "Pusat pemerintahan", description: "Jantung kerajaan. Menjadi penanda perkembangan kota dan pusat administrasi wilayah.", initialLevel: 1, maxLevel: 5, baseDurationMs: 60_000, baseCost: { timber: 90, stone: 70, gold: 35 }, production: { gold: 12 }, mapPosition: { x: 0.5, y: 0.48 }, mapSize: "large", color: "#d4ad63", symbol: "K" },
  farmstead: { id: "farmstead", name: "Farmstead", category: "Produksi pangan", description: "Menghasilkan pangan secara berkala. Produksi berhenti ketika gudang pangan penuh.", initialLevel: 1, maxLevel: 5, baseDurationMs: 18_000, baseCost: { timber: 55, stone: 20 }, production: { food: 180 }, mapPosition: { x: 0.22, y: 0.66 }, mapSize: "normal", color: "#b5bd72", symbol: "F" },
  "timber-yard": { id: "timber-yard", name: "Timber Yard", category: "Produksi kayu", description: "Mengolah kayu untuk pembangunan dan perluasan fasilitas kerajaan.", initialLevel: 1, maxLevel: 5, baseDurationMs: 20_000, baseCost: { timber: 35, stone: 25 }, production: { timber: 145 }, mapPosition: { x: 0.2, y: 0.3 }, mapSize: "normal", color: "#bb895b", symbol: "T" },
  "stone-quarry": { id: "stone-quarry", name: "Stone Quarry", category: "Produksi batu", description: "Menghasilkan batu untuk fondasi, tembok, dan bangunan utama.", initialLevel: 1, maxLevel: 5, baseDurationMs: 22_000, baseCost: { timber: 60, stone: 15 }, production: { stone: 105 }, mapPosition: { x: 0.78, y: 0.68 }, mapSize: "normal", color: "#aab4b7", symbol: "S" },
  "iron-mine": { id: "iron-mine", name: "Iron Mine", category: "Produksi besi", description: "Menyediakan besi untuk fasilitas militer dan teknologi kerajaan.", initialLevel: 1, maxLevel: 5, baseDurationMs: 25_000, baseCost: { timber: 65, stone: 30 }, production: { iron: 78 }, mapPosition: { x: 0.8, y: 0.3 }, mapSize: "normal", color: "#7ca1b5", symbol: "I" },
  barracks: { id: "barracks", name: "Barracks", category: "Fasilitas militer", description: "Melatih pasukan untuk pertahanan dan ekspedisi kerajaan. Level Barracks menentukan kapasitas satu batch latihan.", initialLevel: 1, maxLevel: 5, baseDurationMs: 32_000, baseCost: { timber: 90, stone: 55, iron: 20, gold: 15 }, mapPosition: { x: 0.39, y: 0.82 }, mapSize: "normal", color: "#b36d58", symbol: "B" },
  academy: { id: "academy", name: "Academy", category: "Pusat penelitian", description: "Mengembangkan pengetahuan yang meningkatkan produksi dan efisiensi militer. Level Academy membuka riset lanjutan.", initialLevel: 1, maxLevel: 5, baseDurationMs: 36_000, baseCost: { timber: 100, stone: 65, iron: 15, gold: 20 }, mapPosition: { x: 0.63, y: 0.82 }, mapSize: "normal", color: "#8e87b5", symbol: "A" },
};

export const RESEARCH: Record<ResearchId, ResearchDefinition> = {
  agriculture: { id: "agriculture", name: "Agricultural Stewardship", category: "Ekonomi", description: "Meningkatkan hasil pangan dari seluruh Farmstead sebesar 10% per level.", maxLevel: 3, requiredAcademyLevel: 1, baseDurationMs: 35_000, baseCost: { food: 80, timber: 45, stone: 20 }, productionResource: "food", productionBonusPercent: 10 },
  forestry: { id: "forestry", name: "Sustainable Forestry", category: "Ekonomi", description: "Meningkatkan hasil kayu dari seluruh Timber Yard sebesar 10% per level.", maxLevel: 3, requiredAcademyLevel: 1, baseDurationMs: 40_000, baseCost: { food: 65, timber: 70, stone: 20 }, productionResource: "timber", productionBonusPercent: 10 },
  stonework: { id: "stonework", name: "Advanced Masonry", category: "Ekonomi", description: "Meningkatkan hasil batu dari seluruh Stone Quarry sebesar 10% per level.", maxLevel: 3, requiredAcademyLevel: 1, baseDurationMs: 45_000, baseCost: { food: 60, timber: 50, stone: 45 }, productionResource: "stone", productionBonusPercent: 10 },
  metallurgy: { id: "metallurgy", name: "Improved Smelting", category: "Ekonomi", description: "Meningkatkan hasil besi dari seluruh Iron Mine sebesar 10% per level.", maxLevel: 3, requiredAcademyLevel: 2, baseDurationMs: 70_000, baseCost: { food: 80, timber: 65, iron: 35 }, productionResource: "iron", productionBonusPercent: 10 },
  "military-doctrine": { id: "military-doctrine", name: "Military Doctrine", category: "Militer", description: "Mengurangi waktu pelatihan pasukan sebesar 5% per level. Efek diterapkan pada batch yang baru dimulai.", maxLevel: 3, requiredAcademyLevel: 2, baseDurationMs: 85_000, baseCost: { food: 120, timber: 80, iron: 45, gold: 20 }, trainingSpeedBonusPercent: 5 },
};

export const TROOPS: Record<TroopId, TroopDefinition> = {
  infantry: { id: "infantry", name: "Infantry", category: "Garis depan", description: "Prajurit serbaguna untuk menahan tekanan di garis depan.", baseDurationMs: 3_000, costPerUnit: { food: 8, timber: 2, iron: 1 }, symbol: "I" },
  ranged: { id: "ranged", name: "Ranged", category: "Serangan jarak jauh", description: "Pemanah yang memberikan dukungan serangan dari barisan belakang.", baseDurationMs: 3_500, costPerUnit: { food: 8, timber: 3, iron: 1 }, symbol: "R" },
  cavalry: { id: "cavalry", name: "Cavalry", category: "Manuver cepat", description: "Pasukan berkuda dengan mobilitas tinggi.", baseDurationMs: 5_000, costPerUnit: { food: 12, timber: 2, iron: 2 }, symbol: "C" },
  siege: { id: "siege", name: "Siege", category: "Pengepungan", description: "Unit pendukung untuk menghadapi pertahanan dan struktur lawan.", baseDurationMs: 11_000, costPerUnit: { food: 15, timber: 3, iron: 3 }, symbol: "S" },
};

const startingResources: ResourceAmounts = { food: 720, timber: 950, stone: 760, iron: 520, gold: 420 };
const startingCapacities: ResourceAmounts = { food: 5_000, timber: 5_000, stone: 5_000, iron: 5_000, gold: 2_500 };
const zeroRemainder = () => ({ food: 0, timber: 0, stone: 0, iron: 0, gold: 0 });
const zeroResearch = () => ({ agriculture: 0, forestry: 0, stonework: 0, metallurgy: 0, "military-doctrine": 0 });
const zeroTroops = () => ({ infantry: 0, ranged: 0, cavalry: 0, siege: 0 });

export function createNewGame(now = Date.now()): GameState {
  const buildings = Object.values(BUILDINGS).map((definition) => ({ id: `building-${definition.id}`, definitionId: definition.id, level: definition.initialLevel }));
  return {
    schemaVersion: 4, player: { id: "player-local-001", name: "Penguasa Ardent", createdAt: now },
    resources: { ...startingResources }, capacities: { ...startingCapacities }, productionRemainder: zeroRemainder(),
    buildings, construction: null, researchLevels: zeroResearch(), researchJob: null, troops: zeroTroops(), woundedTroops: zeroTroops(), trainingJob: null,
    battleSequence: 0, battleReports: [], rivals: createInitialRivals(now), lastSimulatedAt: now, lastSavedAt: now,
  };
}
export function findBuilding(state: GameState, buildingId: string) { return state.buildings.find((building) => building.id === buildingId); }
export function getBuildingLevel(state: GameState, id: BuildingId): number { return state.buildings.find((building) => building.definitionId === id)?.level ?? 0; }
export function getProductionRates(state: GameState): ResourceAmounts {
  const rates: ResourceAmounts = { food: 0, timber: 0, stone: 0, iron: 0, gold: 0 };
  for (const building of state.buildings) {
    const definition = BUILDINGS[building.definitionId];
    if (!definition.production) continue;
    for (const [resource, baseRate] of Object.entries(definition.production) as [ResourceId, number][]) rates[resource] += baseRate * building.level;
  }
  for (const research of Object.values(RESEARCH)) {
    if (!research.productionResource || !research.productionBonusPercent) continue;
    const level = state.researchLevels[research.id];
    const multiplier = 1 + (level * research.productionBonusPercent) / 100;
    rates[research.productionResource] = Math.round(rates[research.productionResource] * multiplier * 1_000_000) / 1_000_000;
  }
  return rates;
}
export function getTrainingSpeedBonus(state: GameState): number {
  return Math.min(50, state.researchLevels["military-doctrine"] * (RESEARCH["military-doctrine"].trainingSpeedBonusPercent ?? 0));
}
export function getTrainingBatchCapacity(state: GameState): number { return getBuildingLevel(state, "barracks") * TRAINING_BATCH_PER_BARRACKS_LEVEL; }
export function formatResourceAmount(value: number): string { return Math.floor(value).toLocaleString("id-ID"); }
export function formatDuration(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60), seconds = totalSeconds % 60;
  if (minutes > 0) return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
  return `${seconds}s`;
}
