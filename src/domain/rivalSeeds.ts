import type {
  BuildingId, BuildingInstance, ResearchLevels, ResourceAmounts, RivalArchetype,
  RivalKingdom, TroopCounts,
} from "./model.ts";

const ZERO_RESOURCES: ResourceAmounts = { food: 0, timber: 0, stone: 0, iron: 0, gold: 0 };
const ZERO_RESEARCH: ResearchLevels = {
  agriculture: 0, forestry: 0, stonework: 0, metallurgy: 0, "military-doctrine": 0,
};
const ZERO_TROOPS: TroopCounts = { infantry: 0, ranged: 0, cavalry: 0, siege: 0 };
const STARTING_CAPACITIES: ResourceAmounts = { food: 5_000, timber: 5_000, stone: 5_000, iron: 5_000, gold: 2_500 };
const BUILDING_ORDER: BuildingId[] = [
  "keep", "farmstead", "timber-yard", "stone-quarry", "iron-mine", "barracks", "academy",
];

interface RivalSeed {
  id: string;
  name: string;
  ruler: string;
  motto: string;
  archetype: RivalArchetype;
  seed: number;
  resources: ResourceAmounts;
  troops: TroopCounts;
  buildingLevels: Partial<Record<BuildingId, number>>;
}

export const RIVAL_REALM_SEEDS: readonly RivalSeed[] = [
  {
    id: "veyra", name: "Veyra", ruler: "Duke Aldric Vale",
    motto: "Kekuatan lahir dari keseimbangan dan kesabaran.",
    archetype: "balanced", seed: 0x13579bdf,
    resources: { food: 1_300, timber: 1_450, stone: 1_050, iron: 760, gold: 520 },
    troops: { infantry: 18, ranged: 10, cavalry: 6, siege: 1 },
    buildingLevels: {},
  },
  {
    id: "kharvoss", name: "Kharvoss", ruler: "Marshal Draven",
    motto: "Perbatasan ditentukan oleh mereka yang berani menjaganya.",
    archetype: "warlord", seed: 0x2468ace1,
    resources: { food: 1_500, timber: 1_180, stone: 980, iron: 1_050, gold: 480 },
    troops: { infantry: 22, ranged: 7, cavalry: 12, siege: 2 },
    buildingLevels: { barracks: 2 },
  },
  {
    id: "elyndra", name: "Elyndra", ruler: "Magister Seraphine",
    motto: "Pengetahuan hari ini adalah keunggulan esok hari.",
    archetype: "scholar", seed: 0x31415927,
    resources: { food: 1_150, timber: 1_500, stone: 1_180, iron: 780, gold: 760 },
    troops: { infantry: 15, ranged: 14, cavalry: 5, siege: 1 },
    buildingLevels: { academy: 2 },
  },
  {
    id: "frostmere", name: "Frostmere", ruler: "Queen Isolde",
    motto: "Tidak ada kejayaan yang lebih besar daripada rumah yang aman.",
    archetype: "sentinel", seed: 0x5a17c0de,
    resources: { food: 1_420, timber: 1_250, stone: 1_500, iron: 820, gold: 570 },
    troops: { infantry: 28, ranged: 12, cavalry: 6, siege: 2 },
    buildingLevels: { keep: 2 },
  },
] as const;

export const RIVAL_IDS = RIVAL_REALM_SEEDS.map((seed) => seed.id);

export function createInitialRivals(now: number): RivalKingdom[] {
  return RIVAL_REALM_SEEDS.map((seed, index) => {
    const buildings: BuildingInstance[] = BUILDING_ORDER.map((definitionId) => ({
      id: `rival-${seed.id}-${definitionId}`,
      definitionId,
      level: seed.buildingLevels[definitionId] ?? 1,
    }));
    return {
      id: seed.id,
      name: seed.name,
      ruler: seed.ruler,
      motto: seed.motto,
      archetype: seed.archetype,
      seed: (seed.seed >>> 0),
      decisionSequence: 0,
      lastSimulatedAt: now,
      nextThinkAt: now + (18 + index * 7) * 60_000,
      resources: { ...seed.resources },
      capacities: { ...STARTING_CAPACITIES },
      productionRemainder: { ...ZERO_RESOURCES },
      buildings,
      construction: null,
      researchLevels: { ...ZERO_RESEARCH },
      researchJob: null,
      troops: { ...seed.troops },
      woundedTroops: { ...ZERO_TROOPS },
      trainingJob: null,
      activityLog: [{
        occurredAt: now,
        category: "planning",
        text: `${seed.ruler} mengumpulkan dewan kerajaan dan menyusun rencana awal.`,
      }],
    };
  });
}
