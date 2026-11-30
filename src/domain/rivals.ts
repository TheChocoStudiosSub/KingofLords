import {
  BUILDINGS, MAX_TROOP_STACK, RESEARCH, TROOPS, TRAINING_BATCH_PER_BARRACKS_LEVEL,
} from "./definitions.ts";
import type {
  BuildingId, ResearchId, ResourceAmounts, ResourceId, RivalKingdom,
  TroopId,
} from "./model.ts";
import { BUILDING_IDS, RESEARCH_IDS, RESOURCE_IDS, TROOP_IDS } from "./model.ts";

const HOUR_MS = 60 * 60 * 1_000;
const MAX_ACTIVITY_ENTRIES = 12;
const MIN_DECISION_MS = 16 * 60_000;
const MAX_DECISION_MS = 42 * 60_000;

interface RivalProfile {
  constructionBias: number;
  researchBias: number;
  militaryBias: number;
  armyTarget: number;
  buildingWeights: Record<BuildingId, number>;
  researchWeights: Record<ResearchId, number>;
  troopMix: Record<TroopId, number>;
}
const PROFILES: Record<RivalKingdom["archetype"], RivalProfile> = {
  balanced: {
    constructionBias: 1.1, researchBias: 1.0, militaryBias: 1.15, armyTarget: 150,
    buildingWeights: { keep: 1.15, farmstead: 1.05, "timber-yard": 1.15, "stone-quarry": 0.95, "iron-mine": 1.0, barracks: 1.05, academy: 1.0 },
    researchWeights: { agriculture: 1.1, forestry: 1.05, stonework: 0.9, metallurgy: 1.0, "military-doctrine": 1.0 },
    troopMix: { infantry: 0.4, ranged: 0.25, cavalry: 0.25, siege: 0.1 },
  },
  warlord: {
    constructionBias: 0.95, researchBias: 0.8, militaryBias: 2.0, armyTarget: 220,
    buildingWeights: { keep: 0.95, farmstead: 0.8, "timber-yard": 0.85, "stone-quarry": 0.8, "iron-mine": 1.3, barracks: 1.7, academy: 0.8 },
    researchWeights: { agriculture: 0.5, forestry: 0.5, stonework: 0.55, metallurgy: 1.2, "military-doctrine": 1.7 },
    troopMix: { infantry: 0.3, ranged: 0.1, cavalry: 0.45, siege: 0.15 },
  },
  scholar: {
    constructionBias: 1.0, researchBias: 1.8, militaryBias: 0.75, armyTarget: 115,
    buildingWeights: { keep: 0.95, farmstead: 1.15, "timber-yard": 1.15, "stone-quarry": 1.0, "iron-mine": 1.05, barracks: 0.8, academy: 1.75 },
    researchWeights: { agriculture: 1.35, forestry: 1.35, stonework: 1.2, metallurgy: 1.45, "military-doctrine": 0.8 },
    troopMix: { infantry: 0.35, ranged: 0.4, cavalry: 0.2, siege: 0.05 },
  },
  sentinel: {
    constructionBias: 1.25, researchBias: 1.1, militaryBias: 1.45, armyTarget: 175,
    buildingWeights: { keep: 1.3, farmstead: 1.0, "timber-yard": 0.95, "stone-quarry": 1.35, "iron-mine": 1.05, barracks: 1.4, academy: 1.0 },
    researchWeights: { agriculture: 0.95, forestry: 0.85, stonework: 1.3, metallurgy: 1.1, "military-doctrine": 1.25 },
    troopMix: { infantry: 0.5, ranged: 0.3, cavalry: 0.15, siege: 0.05 },
  },
};

type Candidate =
  | { kind: "construction"; buildingId: string; definitionId: BuildingId; targetLevel: number; durationMs: number; cost: Partial<ResourceAmounts>; score: number }
  | { kind: "research"; researchId: ResearchId; targetLevel: number; durationMs: number; cost: Partial<ResourceAmounts>; score: number }
  | { kind: "training"; troopId: TroopId; quantity: number; batchCapacity: number; durationMs: number; cost: Partial<ResourceAmounts>; score: number };

function zeroResources(): ResourceAmounts {
  return { food: 0, timber: 0, stone: 0, iron: 0, gold: 0 };
}
function sumTroops(counts: RivalKingdom["troops"]): number {
  return TROOP_IDS.reduce((sum, id) => sum + counts[id], 0);
}
function getBuildingLevel(rival: RivalKingdom, id: BuildingId): number {
  return rival.buildings.find((building) => building.definitionId === id)?.level ?? 0;
}
function scaleCost(base: Partial<ResourceAmounts>, multiplier: number): Partial<ResourceAmounts> {
  return Object.fromEntries(
    Object.entries(base).map(([resource, amount]) => [resource, Math.ceil((amount ?? 0) * multiplier)]),
  ) as Partial<ResourceAmounts>;
}
function canAfford(resources: ResourceAmounts, cost: Partial<ResourceAmounts>): boolean {
  return Object.entries(cost).every(([resource, amount]) => resources[resource as ResourceId] >= (amount ?? 0));
}
function spend(resources: ResourceAmounts, cost: Partial<ResourceAmounts>): void {
  for (const [resource, amount] of Object.entries(cost)) resources[resource as ResourceId] -= amount ?? 0;
}
function randomUnit(rival: RivalKingdom): number {
  let value = rival.seed >>> 0;
  if (value === 0) value = 0x9e3779b9;
  value ^= value << 13;
  value ^= value >>> 17;
  value ^= value << 5;
  rival.seed = value >>> 0;
  return rival.seed / 0x1_0000_0000;
}
function getDecisionDelay(rival: RivalKingdom): number {
  return MIN_DECISION_MS + Math.floor(randomUnit(rival) * (MAX_DECISION_MS - MIN_DECISION_MS + 1));
}
function addActivity(rival: RivalKingdom, at: number, category: "economy" | "research" | "military" | "planning", text: string): void {
  rival.activityLog.push({ occurredAt: at, category, text });
  rival.activityLog = rival.activityLog.slice(-MAX_ACTIVITY_ENTRIES);
}
function getProductionRates(rival: RivalKingdom): ResourceAmounts {
  const rates = zeroResources();
  for (const building of rival.buildings) {
    const definition = BUILDINGS[building.definitionId];
    if (!definition.production) continue;
    for (const [resource, baseRate] of Object.entries(definition.production) as [ResourceId, number][]) {
      rates[resource] += baseRate * building.level;
    }
  }
  for (const research of Object.values(RESEARCH)) {
    if (!research.productionResource || !research.productionBonusPercent) continue;
    const level = rival.researchLevels[research.id];
    const multiplier = 1 + (level * research.productionBonusPercent) / 100;
    rates[research.productionResource] = Math.round(rates[research.productionResource] * multiplier * 1_000_000) / 1_000_000;
  }
  return rates;
}
function settleProduction(rival: RivalKingdom, from: number, to: number): void {
  if (to <= from) return;
  const rates = getProductionRates(rival), elapsed = to - from;
  for (const resource of RESOURCE_IDS) {
    if (rival.resources[resource] >= rival.capacities[resource] || rates[resource] <= 0) {
      rival.productionRemainder[resource] = 0;
      continue;
    }
    const exact = rates[resource] * elapsed / HOUR_MS + rival.productionRemainder[resource];
    const whole = Math.floor(exact + Number.EPSILON);
    const next = Math.min(rival.capacities[resource], rival.resources[resource] + whole);
    rival.resources[resource] = next;
    rival.productionRemainder[resource] = next >= rival.capacities[resource] ? 0 : Math.max(0, exact - whole);
  }
}
function trainingSpeedBonus(rival: RivalKingdom): number {
  return Math.min(50, rival.researchLevels["military-doctrine"] * (RESEARCH["military-doctrine"].trainingSpeedBonusPercent ?? 0));
}
function getCandidates(rival: RivalKingdom): Candidate[] {
  const profile = PROFILES[rival.archetype];
  const candidates: Candidate[] = [];

  if (rival.construction === null) {
    for (const buildingId of BUILDING_IDS) {
      const building = rival.buildings.find((item) => item.definitionId === buildingId);
      if (!building) continue;
      const definition = BUILDINGS[buildingId], targetLevel = building.level + 1;
      if (targetLevel > definition.maxLevel) continue;
      const cost = scaleCost(definition.baseCost, targetLevel);
      if (!canAfford(rival.resources, cost)) continue;
      const levelRoom = 1 + (definition.maxLevel - building.level) * 0.14;
      candidates.push({
        kind: "construction", buildingId: building.id, definitionId: buildingId, targetLevel,
        durationMs: definition.baseDurationMs * (targetLevel - 1), cost,
        score: profile.constructionBias * profile.buildingWeights[buildingId] * levelRoom,
      });
    }
  }

  if (rival.researchJob === null) {
    const academyLevel = getBuildingLevel(rival, "academy");
    for (const researchId of RESEARCH_IDS) {
      const definition = RESEARCH[researchId], targetLevel = rival.researchLevels[researchId] + 1;
      if (targetLevel > definition.maxLevel || academyLevel < definition.requiredAcademyLevel) continue;
      const cost = scaleCost(definition.baseCost, targetLevel);
      if (!canAfford(rival.resources, cost)) continue;
      candidates.push({
        kind: "research", researchId, targetLevel,
        durationMs: definition.baseDurationMs * targetLevel, cost,
        score: profile.researchBias * profile.researchWeights[researchId] * (1 + (definition.maxLevel - rival.researchLevels[researchId]) * 0.12),
      });
    }
  }

  if (rival.trainingJob === null) {
    const barracksLevel = getBuildingLevel(rival, "barracks");
    const batchCapacity = barracksLevel * TRAINING_BATCH_PER_BARRACKS_LEVEL;
    const currentArmy = sumTroops(rival.troops);
    if (batchCapacity > 0 && currentArmy < profile.armyTarget) {
      for (const troopId of TROOP_IDS) {
        const definition = TROOPS[troopId];
        const desired = Math.max(1, Math.round(profile.armyTarget * profile.troopMix[troopId]));
        const deficit = desired - rival.troops[troopId];
        if (deficit < 1 || rival.troops[troopId] >= MAX_TROOP_STACK) continue;
        let affordable = MAX_TROOP_STACK;
        for (const [resource, perUnit] of Object.entries(definition.costPerUnit)) {
          if ((perUnit ?? 0) > 0) affordable = Math.min(affordable, Math.floor(rival.resources[resource as ResourceId] / (perUnit ?? 1)));
        }
        const quantity = Math.min(batchCapacity, deficit, affordable, MAX_TROOP_STACK - rival.troops[troopId]);
        if (quantity < 1) continue;
        const cost = Object.fromEntries(
          Object.entries(definition.costPerUnit).map(([resource, perUnit]) => [resource, (perUnit ?? 0) * quantity]),
        ) as Partial<ResourceAmounts>;
        if (!canAfford(rival.resources, cost)) continue;
        const targetProgress = deficit / desired;
        candidates.push({
          kind: "training", troopId, quantity, batchCapacity, cost,
          durationMs: Math.max(1_000, Math.ceil(definition.baseDurationMs * quantity * (1 - trainingSpeedBonus(rival) / 100))),
          score: profile.militaryBias * (0.55 + targetProgress) * (0.75 + profile.troopMix[troopId]),
        });
      }
    }
  }
  return candidates;
}
function chooseCandidate(rival: RivalKingdom, candidates: Candidate[]): Candidate | null {
  if (candidates.length === 0) return null;
  const total = candidates.reduce((sum, candidate) => sum + candidate.score, 0);
  let selection = randomUnit(rival) * total;
  for (const candidate of candidates) {
    selection -= candidate.score;
    if (selection <= 0) return candidate;
  }
  return candidates[candidates.length - 1] ?? null;
}
function makeDecision(rival: RivalKingdom, at: number): void {
  rival.decisionSequence += 1;

  // Real players do not optimize every single login. Occasional planning sessions are deliberate.
  if (randomUnit(rival) < 0.08) {
    addActivity(rival, at, "planning", "Meninjau persediaan dan mengamati perkembangan kerajaan tetangga.");
    return;
  }

  const candidate = chooseCandidate(rival, getCandidates(rival));
  if (!candidate) {
    addActivity(rival, at, "planning", "Mengumpulkan persediaan sambil menunggu antrean dan biaya berikutnya siap.");
    return;
  }

  if (candidate.kind === "construction") {
    const definition = BUILDINGS[candidate.definitionId];
    spend(rival.resources, candidate.cost);
    rival.construction = {
      id: `${rival.id}:construction:${rival.decisionSequence}`,
      buildingId: candidate.buildingId, targetLevel: candidate.targetLevel,
      startedAt: at, completesAt: at + candidate.durationMs,
      durationMs: candidate.durationMs, cost: { ...candidate.cost },
    };
    addActivity(rival, at, "economy", `Memulai upgrade ${definition.name} ke level ${candidate.targetLevel}.`);
    return;
  }

  if (candidate.kind === "research") {
    const definition = RESEARCH[candidate.researchId];
    spend(rival.resources, candidate.cost);
    rival.researchJob = {
      id: `${rival.id}:research:${rival.decisionSequence}`,
      researchId: candidate.researchId, targetLevel: candidate.targetLevel,
      startedAt: at, completesAt: at + candidate.durationMs,
      durationMs: candidate.durationMs, cost: { ...candidate.cost },
    };
    addActivity(rival, at, "research", `Memulai riset ${definition.name} level ${candidate.targetLevel}.`);
    return;
  }

  const definition = TROOPS[candidate.troopId];
  spend(rival.resources, candidate.cost);
  rival.trainingJob = {
    id: `${rival.id}:training:${rival.decisionSequence}`,
    troopId: candidate.troopId, quantity: candidate.quantity,
    batchCapacitySnapshot: candidate.batchCapacity,
    startedAt: at, completesAt: at + candidate.durationMs,
    durationMs: candidate.durationMs, cost: { ...candidate.cost },
  };
  addActivity(rival, at, "military", `Merekrut ${candidate.quantity} ${definition.name} untuk memperkuat garnisun.`);
}
function completeJobs(rival: RivalKingdom, at: number): void {
  if (rival.construction && rival.construction.completesAt <= at) {
    const job = rival.construction;
    const building = rival.buildings.find((item) => item.id === job.buildingId);
    if (building) {
      building.level = job.targetLevel;
      addActivity(rival, at, "economy", `${BUILDINGS[building.definitionId].name} sekarang level ${building.level}.`);
    }
    rival.construction = null;
  }
  if (rival.researchJob && rival.researchJob.completesAt <= at) {
    const job = rival.researchJob;
    rival.researchLevels[job.researchId] = job.targetLevel;
    addActivity(rival, at, "research", `Riset ${RESEARCH[job.researchId].name} level ${job.targetLevel} selesai.`);
    rival.researchJob = null;
  }
  if (rival.trainingJob && rival.trainingJob.completesAt <= at) {
    const job = rival.trainingJob;
    rival.troops[job.troopId] = Math.min(MAX_TROOP_STACK, rival.troops[job.troopId] + job.quantity);
    addActivity(rival, at, "military", `Pelatihan ${job.quantity} ${TROOPS[job.troopId].name} selesai.`);
    rival.trainingJob = null;
  }
}

export function advanceRivals(rivals: RivalKingdom[], from: number, to: number): number {
  if (!Number.isSafeInteger(from) || !Number.isSafeInteger(to) || to <= from) return 0;
  let decisions = 0;
  for (const rival of rivals) {
    let cursor = Math.max(from, rival.lastSimulatedAt);
    if (cursor >= to) continue;

    while (true) {
      const dueTimes = [
        rival.construction?.completesAt,
        rival.researchJob?.completesAt,
        rival.trainingJob?.completesAt,
        rival.nextThinkAt,
      ].filter((time): time is number => time !== undefined && time <= to);
      if (dueTimes.length === 0) break;

      const eventAt = Math.max(cursor, Math.min(...dueTimes));
      settleProduction(rival, cursor, eventAt);
      cursor = eventAt;
      completeJobs(rival, cursor);

      if (rival.nextThinkAt <= cursor) {
        makeDecision(rival, cursor);
        rival.nextThinkAt = cursor + getDecisionDelay(rival);
        decisions += 1;
      }
    }

    settleProduction(rival, cursor, to);
    rival.lastSimulatedAt = to;
  }
  return decisions;
}
