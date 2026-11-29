import type { BuildingDefinition, BuildingId, GameState, ResourceAmounts, ResourceId } from "./model.ts";

export const MAX_OFFLINE_MS = 7 * 24 * 60 * 60 * 1000;
export const HOUR_MS = 60 * 60 * 1000;

export const RESOURCE_META: Record<ResourceId, { label: string; symbol: string; color: string }> = {
  food: { label: "Food", symbol: "✦", color: "#b6c86b" },
  timber: { label: "Timber", symbol: "▥", color: "#c58b55" },
  stone: { label: "Stone", symbol: "◆", color: "#a9b4b7" },
  iron: { label: "Iron", symbol: "⬟", color: "#83a7b8" },
  gold: { label: "Gold", symbol: "◈", color: "#e5c06e" },
};

export const BUILDINGS: Record<BuildingId, BuildingDefinition> = {
  keep: {
    id: "keep", name: "Keep", category: "Pusat pemerintahan",
    description: "Jantung kerajaan. Menjadi penanda perkembangan kota dan pusat administrasi wilayah.",
    initialLevel: 1, maxLevel: 5, baseDurationMs: 60_000,
    baseCost: { timber: 90, stone: 70, gold: 35 }, production: { gold: 12 },
    mapPosition: { x: 0.5, y: 0.48 }, mapSize: "large", color: "#d4ad63", symbol: "K",
  },
  farmstead: {
    id: "farmstead", name: "Farmstead", category: "Produksi pangan",
    description: "Menghasilkan pangan secara berkala. Produksi berhenti ketika gudang pangan penuh.",
    initialLevel: 1, maxLevel: 5, baseDurationMs: 18_000,
    baseCost: { timber: 55, stone: 20 }, production: { food: 180 },
    mapPosition: { x: 0.22, y: 0.66 }, mapSize: "normal", color: "#b5bd72", symbol: "F",
  },
  "timber-yard": {
    id: "timber-yard", name: "Timber Yard", category: "Produksi kayu",
    description: "Mengolah kayu untuk pembangunan dan perluasan fasilitas kerajaan.",
    initialLevel: 1, maxLevel: 5, baseDurationMs: 20_000,
    baseCost: { timber: 35, stone: 25 }, production: { timber: 145 },
    mapPosition: { x: 0.2, y: 0.3 }, mapSize: "normal", color: "#bb895b", symbol: "T",
  },
  "stone-quarry": {
    id: "stone-quarry", name: "Stone Quarry", category: "Produksi batu",
    description: "Menghasilkan batu untuk fondasi, tembok, dan bangunan utama.",
    initialLevel: 1, maxLevel: 5, baseDurationMs: 22_000,
    baseCost: { timber: 60, stone: 15 }, production: { stone: 105 },
    mapPosition: { x: 0.78, y: 0.68 }, mapSize: "normal", color: "#aab4b7", symbol: "S",
  },
  "iron-mine": {
    id: "iron-mine", name: "Iron Mine", category: "Produksi besi",
    description: "Menyediakan besi untuk fasilitas militer dan teknologi kerajaan.",
    initialLevel: 1, maxLevel: 5, baseDurationMs: 25_000,
    baseCost: { timber: 65, stone: 30 }, production: { iron: 78 },
    mapPosition: { x: 0.8, y: 0.3 }, mapSize: "normal", color: "#7ca1b5", symbol: "I",
  },
  barracks: {
    id: "barracks", name: "Barracks", category: "Fasilitas militer",
    description: "Barak prajurit. Peningkatan fasilitas ini membuka ruang untuk sistem pasukan pada milestone berikutnya.",
    initialLevel: 1, maxLevel: 5, baseDurationMs: 32_000,
    baseCost: { timber: 90, stone: 55, iron: 20, gold: 15 },
    mapPosition: { x: 0.39, y: 0.82 }, mapSize: "normal", color: "#b36d58", symbol: "B",
  },
  academy: {
    id: "academy", name: "Academy", category: "Pusat penelitian",
    description: "Pusat pengetahuan kerajaan. Sistem riset akan dihubungkan setelah loop kota dan ekonomi stabil.",
    initialLevel: 1, maxLevel: 5, baseDurationMs: 36_000,
    baseCost: { timber: 100, stone: 65, iron: 15, gold: 20 },
    mapPosition: { x: 0.63, y: 0.82 }, mapSize: "normal", color: "#8e87b5", symbol: "A",
  },
};

const startingResources: ResourceAmounts = { food: 720, timber: 950, stone: 760, iron: 520, gold: 420 };
const startingCapacities: ResourceAmounts = { food: 5_000, timber: 5_000, stone: 5_000, iron: 5_000, gold: 2_500 };
const zeroRemainder = (): Record<ResourceId, number> => ({ food: 0, timber: 0, stone: 0, iron: 0, gold: 0 });

export function createNewGame(now = Date.now()): GameState {
  const buildings = Object.values(BUILDINGS).map((definition) => ({
    id: `building-${definition.id}`, definitionId: definition.id, level: definition.initialLevel,
  }));
  return {
    schemaVersion: 1,
    player: { id: "player-local-001", name: "Penguasa Ardent", createdAt: now },
    resources: { ...startingResources }, capacities: { ...startingCapacities },
    productionRemainder: zeroRemainder(), buildings, construction: null,
    lastSimulatedAt: now, lastSavedAt: now,
  };
}

export function findBuilding(state: GameState, buildingId: string) {
  return state.buildings.find((building) => building.id === buildingId);
}

export function getProductionRates(state: GameState): ResourceAmounts {
  const rates: ResourceAmounts = { food: 0, timber: 0, stone: 0, iron: 0, gold: 0 };
  for (const building of state.buildings) {
    const definition = BUILDINGS[building.definitionId];
    if (!definition.production) continue;
    for (const [resource, baseRate] of Object.entries(definition.production) as [ResourceId, number][]) {
      rates[resource] += baseRate * building.level;
    }
  }
  return rates;
}

export function formatResourceAmount(value: number): string {
  return Math.floor(value).toLocaleString("id-ID");
}

export function formatDuration(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes > 0) return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
  return `${seconds}s`;
}
