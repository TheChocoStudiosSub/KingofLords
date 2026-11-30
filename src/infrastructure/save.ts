import { BUILDINGS, MAX_BATTLE_REPORTS, MAX_BATTLE_ROUNDS, MAX_TROOP_STACK, RESEARCH } from "../domain/definitions.ts";
import { BUILDING_IDS, RESOURCE_IDS, RESEARCH_IDS, TROOP_IDS, type BattleReport, type GameState, type RivalKingdom, type TroopCounts } from "../domain/model.ts";
import { createInitialRivals, RIVAL_IDS } from "../domain/rivalSeeds.ts";

const CURRENT_KEY = "kingoflords.save.current";
const BACKUP_KEY = "kingoflords.save.backup";
export interface SaveStorage { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void; }
export type LoadResult =
  | { kind: "current"; state: GameState; migrated: boolean }
  | { kind: "backup"; state: GameState; message: string }
  | { kind: "empty" }
  | { kind: "invalid"; message: string };

function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null && !Array.isArray(value); }
function isFiniteNonNegative(value: unknown): value is number { return typeof value === "number" && Number.isFinite(value) && value >= 0; }
function isNonNegativeInteger(value: unknown): value is number { return Number.isSafeInteger(value) && (value as number) >= 0; }
function hasOnlyResourceCosts(value: unknown): value is Partial<GameState["resources"]> {
  if (!isRecord(value)) return false;
  return Object.entries(value).every(([resource, amount]) => (RESOURCE_IDS as readonly string[]).includes(resource) && isNonNegativeInteger(amount));
}
function validateTimedJob(value: unknown, lastSimulatedAt: number): value is Record<string, unknown> {
  return isRecord(value) && typeof value.id === "string" && isNonNegativeInteger(value.startedAt)
    && isNonNegativeInteger(value.completesAt) && isNonNegativeInteger(value.durationMs)
    && (value.durationMs as number) > 0 && value.completesAt === (value.startedAt as number) + (value.durationMs as number)
    && (value.startedAt as number) <= lastSimulatedAt && hasOnlyResourceCosts(value.cost);
}
function validateTroopCounts(value: unknown): value is TroopCounts {
  if (!isRecord(value)) return false;
  return TROOP_IDS.every(id => isNonNegativeInteger(value[id]) && value[id] <= MAX_TROOP_STACK);
}
function validateRival(value: unknown, gameTime: number): value is RivalKingdom {
  if (!isRecord(value) || typeof value.id !== "string" || !RIVAL_IDS.includes(value.id)) return false;
  if (typeof value.name !== "string" || value.name.length < 1 || value.name.length > 40
    || typeof value.ruler !== "string" || value.ruler.length < 1 || value.ruler.length > 60
    || typeof value.motto !== "string" || value.motto.length > 120) return false;
  if (!["balanced", "warlord", "scholar", "sentinel"].includes(String(value.archetype))) return false;
  if (!isNonNegativeInteger(value.seed) || value.seed > 0xffff_ffff
    || !isNonNegativeInteger(value.decisionSequence)
    || !isNonNegativeInteger(value.lastSimulatedAt) || value.lastSimulatedAt !== gameTime
    || !isNonNegativeInteger(value.nextThinkAt) || value.nextThinkAt < gameTime) return false;
  if (!isRecord(value.resources) || !isRecord(value.capacities) || !isRecord(value.productionRemainder)) return false;
  for (const resource of RESOURCE_IDS) {
    if (!isNonNegativeInteger(value.resources[resource]) || !isNonNegativeInteger(value.capacities[resource])
      || value.capacities[resource] <= 0 || value.resources[resource] > value.capacities[resource]) return false;
    if (!isFiniteNonNegative(value.productionRemainder[resource]) || value.productionRemainder[resource] >= 1) return false;
  }

  if (!Array.isArray(value.buildings) || value.buildings.length !== BUILDING_IDS.length) return false;
  const buildingIds = new Set<string>(), definitions = new Set<string>();
  for (const item of value.buildings) {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.definitionId !== "string"
      || !(BUILDING_IDS as readonly string[]).includes(item.definitionId)) return false;
    const definition = BUILDINGS[item.definitionId as keyof typeof BUILDINGS];
    if (!isNonNegativeInteger(item.level) || item.level < 1 || item.level > definition.maxLevel
      || buildingIds.has(item.id) || definitions.has(item.definitionId)) return false;
    buildingIds.add(item.id);
    definitions.add(item.definitionId);
  }
  if (definitions.size !== BUILDING_IDS.length) return false;
  const academy = value.buildings.find(item => isRecord(item) && item.definitionId === "academy");
  const barracks = value.buildings.find(item => isRecord(item) && item.definitionId === "barracks");
  if (!isRecord(academy) || !isNonNegativeInteger(academy.level) || !isRecord(barracks) || !isNonNegativeInteger(barracks.level)) return false;

  if (!isRecord(value.researchLevels) || !validateTroopCounts(value.troops) || !validateTroopCounts(value.woundedTroops)) return false;
  for (const researchId of RESEARCH_IDS) {
    const level = value.researchLevels[researchId];
    if (!isNonNegativeInteger(level) || level > RESEARCH[researchId].maxLevel) return false;
    if (level > 0 && academy.level < RESEARCH[researchId].requiredAcademyLevel) return false;
  }

  if (value.construction !== null) {
    const job = value.construction;
    if (!validateTimedJob(job, gameTime) || typeof job.buildingId !== "string"
      || !buildingIds.has(job.buildingId) || !isNonNegativeInteger(job.targetLevel)) return false;
    const target = value.buildings.find(item => isRecord(item) && item.id === job.buildingId);
    if (!isRecord(target)) return false;
    const definition = BUILDINGS[target.definitionId as keyof typeof BUILDINGS];
    if (job.targetLevel !== (target.level as number) + 1 || job.targetLevel > definition.maxLevel) return false;
  }
  if (value.researchJob !== null) {
    const job = value.researchJob;
    if (!validateTimedJob(job, gameTime) || typeof job.researchId !== "string"
      || !(RESEARCH_IDS as readonly string[]).includes(job.researchId)) return false;
    const researchId = job.researchId as keyof typeof RESEARCH;
    if (!isNonNegativeInteger(job.targetLevel)
      || job.targetLevel !== (value.researchLevels[researchId] as number) + 1
      || job.targetLevel > RESEARCH[researchId].maxLevel
      || academy.level < RESEARCH[researchId].requiredAcademyLevel) return false;
  }
  if (value.trainingJob !== null) {
    const job = value.trainingJob;
    if (!validateTimedJob(job, gameTime) || typeof job.troopId !== "string"
      || !(TROOP_IDS as readonly string[]).includes(job.troopId)) return false;
    if (!isNonNegativeInteger(job.quantity) || job.quantity < 1
      || !isNonNegativeInteger(job.batchCapacitySnapshot) || job.quantity > job.batchCapacitySnapshot
      || job.batchCapacitySnapshot % 50 !== 0 || job.batchCapacitySnapshot > (barracks.level as number) * 50
      || (value.troops[job.troopId as keyof TroopCounts] as number) + job.quantity > MAX_TROOP_STACK) return false;
  }

  if (!Array.isArray(value.activityLog) || value.activityLog.length > 12) return false;
  for (const activity of value.activityLog) {
    if (!isRecord(activity) || !isNonNegativeInteger(activity.occurredAt) || activity.occurredAt > gameTime
      || !["economy", "research", "military", "planning"].includes(String(activity.category))
      || typeof activity.text !== "string" || activity.text.length < 1 || activity.text.length > 240) return false;
  }
  return true;
}
function validateBattleSide(value: unknown, mode: "drill" | "field"): boolean {
  if (!isRecord(value)) return false;
  const keys = ["initial", "survivors", "simulatedWounded", "simulatedDead", "settledWounded", "settledDead"] as const;
  for (const key of keys) if (!validateTroopCounts(value[key])) return false;
  const initial = value.initial as TroopCounts, survivors = value.survivors as TroopCounts;
  const wounded = value.simulatedWounded as TroopCounts, dead = value.simulatedDead as TroopCounts;
  const settledWounded = value.settledWounded as TroopCounts, settledDead = value.settledDead as TroopCounts;
  for (const id of TROOP_IDS) {
    if (survivors[id] + wounded[id] + dead[id] !== initial[id]) return false;
    if (settledWounded[id] + settledDead[id] > initial[id]) return false;
    if (mode === "drill" && (settledWounded[id] !== 0 || settledDead[id] !== 0)) return false;
    if (mode === "field" && (settledWounded[id] > wounded[id] + Math.floor(dead[id] * 0.45)
      || settledWounded[id] + settledDead[id] !== wounded[id] + dead[id])) return false;
  }
  return true;
}
function validateBattleReport(value: unknown): value is BattleReport {
  if (!isRecord(value) || typeof value.id !== "string" || value.id.length < 1 || value.id.length > 100) return false;
  if (!isNonNegativeInteger(value.seed) || value.seed > 0xffff_ffff || !isNonNegativeInteger(value.occurredAt)) return false;
  if (value.mode !== "drill" && value.mode !== "field") return false;
  const formations = ["balanced-line", "defensive-phalanx", "breakthrough-wedge"];
  if (!formations.includes(String(value.formation)) || !formations.includes(String(value.defenderFormation))) return false;
  if (!["attacker", "defender", "draw"].includes(String(value.winner))) return false;
  if (!isNonNegativeInteger(value.rounds) || value.rounds < 1 || value.rounds > MAX_BATTLE_ROUNDS) return false;
  if (!isNonNegativeInteger(value.attackerDamage) || !isNonNegativeInteger(value.defenderDamage)) return false;
  if (!validateBattleSide(value.attacker, value.mode) || !validateBattleSide(value.defender, "drill")) return false;
  if (!Array.isArray(value.timeline) || value.timeline.length < 1 || value.timeline.length > 14
    || !value.timeline.every(entry => typeof entry === "string" && entry.length <= 240)) return false;
  return true;
}

export function validateGameState(value: unknown): value is GameState {
  if (!isRecord(value) || value.schemaVersion !== 4) return false;
  if (!isRecord(value.player) || typeof value.player.id !== "string" || typeof value.player.name !== "string") return false;
  if (!isNonNegativeInteger(value.player.createdAt) || !isNonNegativeInteger(value.lastSimulatedAt) || !isNonNegativeInteger(value.lastSavedAt)) return false;
  if (!Array.isArray(value.buildings) || value.buildings.length !== BUILDING_IDS.length) return false;
  if (!isRecord(value.resources) || !isRecord(value.capacities) || !isRecord(value.productionRemainder)) return false;

  for (const resource of RESOURCE_IDS) {
    if (!isNonNegativeInteger(value.resources[resource]) || !isNonNegativeInteger(value.capacities[resource]) || value.capacities[resource] <= 0) return false;
    if (!isFiniteNonNegative(value.productionRemainder[resource]) || value.resources[resource] > value.capacities[resource] || value.productionRemainder[resource] >= 1) return false;
  }

  const ids = new Set<string>(), seenDefinitions = new Set<string>();
  for (const item of value.buildings) {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.definitionId !== "string" || !(BUILDING_IDS as readonly string[]).includes(item.definitionId)) return false;
    const definition = BUILDINGS[item.definitionId as keyof typeof BUILDINGS];
    if (!Number.isInteger(item.level) || (item.level as number) < 1 || (item.level as number) > definition.maxLevel || ids.has(item.id) || seenDefinitions.has(item.definitionId)) return false;
    ids.add(item.id); seenDefinitions.add(item.definitionId);
  }
  if (seenDefinitions.size !== BUILDING_IDS.length) return false;
  const academy = value.buildings.find(item => isRecord(item) && item.definitionId === "academy");
  if (!isRecord(academy) || !isNonNegativeInteger(academy.level)) return false;

  if (!isRecord(value.researchLevels) || !isRecord(value.troops) || !validateTroopCounts(value.woundedTroops)) return false;
  for (const researchId of RESEARCH_IDS) {
    const level = value.researchLevels[researchId];
    if (!isNonNegativeInteger(level) || level > RESEARCH[researchId].maxLevel) return false;
    if (level > 0 && academy.level < RESEARCH[researchId].requiredAcademyLevel) return false;
  }
  for (const troopId of TROOP_IDS) {
    const count = value.troops[troopId];
    if (!isNonNegativeInteger(count) || count > MAX_TROOP_STACK) return false;
  }

  if (value.construction !== null) {
    const job = value.construction;
    if (!validateTimedJob(job, value.lastSimulatedAt as number) || typeof job.buildingId !== "string" || !ids.has(job.buildingId) || !isNonNegativeInteger(job.targetLevel)) return false;
    const target = value.buildings.find(item => isRecord(item) && item.id === job.buildingId);
    if (!isRecord(target)) return false;
    const definition = BUILDINGS[target.definitionId as keyof typeof BUILDINGS];
    if (!definition || job.targetLevel !== (target.level as number) + 1 || job.targetLevel > definition.maxLevel) return false;
  }

  if (value.researchJob !== null) {
    const job = value.researchJob;
    if (!validateTimedJob(job, value.lastSimulatedAt as number) || typeof job.researchId !== "string" || !(RESEARCH_IDS as readonly string[]).includes(job.researchId)) return false;
    const researchId = job.researchId as keyof typeof RESEARCH;
    if (!isNonNegativeInteger(job.targetLevel) || job.targetLevel !== (value.researchLevels[researchId] as number) + 1 || job.targetLevel > RESEARCH[researchId].maxLevel) return false;
    if (academy.level < RESEARCH[researchId].requiredAcademyLevel) return false;
  }

  if (value.trainingJob !== null) {
    const job = value.trainingJob;
    if (!validateTimedJob(job, value.lastSimulatedAt as number) || typeof job.troopId !== "string" || !(TROOP_IDS as readonly string[]).includes(job.troopId)) return false;
    if (!isNonNegativeInteger(job.quantity) || job.quantity < 1 || !isNonNegativeInteger(job.batchCapacitySnapshot) || job.quantity > job.batchCapacitySnapshot || job.batchCapacitySnapshot % 50 !== 0) return false;
    const barracks = value.buildings.find(item => isRecord(item) && item.definitionId === "barracks");
    if (!isRecord(barracks) || job.batchCapacitySnapshot > (barracks.level as number) * 50) return false;
    if ((value.troops[job.troopId as keyof TroopCounts] as number) + job.quantity > MAX_TROOP_STACK) return false;
  }

  if (!isNonNegativeInteger(value.battleSequence) || !Array.isArray(value.battleReports) || value.battleReports.length > MAX_BATTLE_REPORTS) return false;
  if (!Array.isArray(value.rivals) || value.rivals.length !== RIVAL_IDS.length) return false;
  const rivalIds = new Set<string>();
  for (const rival of value.rivals) {
    if (!validateRival(rival, value.lastSimulatedAt as number) || rivalIds.has(rival.id)) return false;
    rivalIds.add(rival.id);
  }
  if (RIVAL_IDS.some(id => !rivalIds.has(id))) return false;
  const reportIds = new Set<string>();
  for (const report of value.battleReports) {
    if (!validateBattleReport(report) || reportIds.has(report.id)) return false;
    reportIds.add(report.id);
  }
  return true;
}

function migrateSave(value: unknown): { state: unknown; migrated: boolean } | null {
  if (!isRecord(value)) return null;
  let state: Record<string, unknown> = { ...value };
  let migrated = false;
  if (state.schemaVersion === 1) {
    state = {
      ...state, schemaVersion: 2,
      researchLevels: { agriculture: 0, forestry: 0, stonework: 0, metallurgy: 0, "military-doctrine": 0 },
      researchJob: null, troops: { infantry: 0, ranged: 0, cavalry: 0, siege: 0 }, trainingJob: null,
    };
    migrated = true;
  }
  if (state.schemaVersion === 2) {
    state = {
      ...state, schemaVersion: 3,
      woundedTroops: { infantry: 0, ranged: 0, cavalry: 0, siege: 0 },
      battleSequence: 0, battleReports: [],
    };
    migrated = true;
  }
  if (state.schemaVersion === 3) {
    if (!isNonNegativeInteger(state.lastSimulatedAt)) return null;
    state = {
      ...state,
      schemaVersion: 4,
      rivals: createInitialRivals(state.lastSimulatedAt),
    };
    migrated = true;
  }
  if (state.schemaVersion !== 4) return null;
  return { state, migrated };
}
function parseSave(serialized: string): { state: GameState; migrated: boolean } | null {
  try {
    const parsed: unknown = JSON.parse(serialized), result = migrateSave(parsed);
    if (!result || !validateGameState(result.state)) return null;
    return { state: result.state, migrated: result.migrated };
  } catch { return null; }
}
export function loadGame(storage: SaveStorage): LoadResult {
  const current = storage.getItem(CURRENT_KEY), backup = storage.getItem(BACKUP_KEY);
  if (current !== null) {
    const result = parseSave(current);
    if (result) {
      if (result.migrated) { try { storage.setItem(BACKUP_KEY, current); storage.setItem(CURRENT_KEY, JSON.stringify(result.state)); } catch { /* Keep migrated state in memory. */ } }
      return { kind: "current", state: result.state, migrated: result.migrated };
    }
  }
  if (backup !== null) {
    const result = parseSave(backup);
    if (result) {
      try { storage.setItem(CURRENT_KEY, JSON.stringify(result.state)); } catch { /* Keep recovered state in memory. */ }
      return { kind: "backup", state: result.state, message: "Simpanan utama rusak. Data dipulihkan dari salinan cadangan." };
    }
  }
  if (current === null && backup === null) return { kind: "empty" };
  return { kind: "invalid", message: "Simpanan tidak valid dan tidak ada cadangan yang bisa dipulihkan." };
}
export function saveGame(state: GameState, storage: SaveStorage, now = Date.now()): GameState {
  if (!validateGameState(state)) throw new Error("State game tidak lolos validasi. Simpanan lama dipertahankan.");
  if (!Number.isSafeInteger(now)) throw new Error("Waktu penyimpanan tidak valid.");
  const nextState = { ...state, lastSavedAt: now }, serialized = JSON.stringify(nextState), current = storage.getItem(CURRENT_KEY);
  if (current !== null && parseSave(current) !== null) storage.setItem(BACKUP_KEY, current);
  storage.setItem(CURRENT_KEY, serialized);
  return nextState;
}
export function clearSaveForTests(storage: SaveStorage): void { storage.removeItem(CURRENT_KEY); storage.removeItem(BACKUP_KEY); }
export const SAVE_KEYS = { current: CURRENT_KEY, backup: BACKUP_KEY } as const;
