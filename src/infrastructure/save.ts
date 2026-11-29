import { BUILDINGS } from "../domain/definitions.ts";
import { BUILDING_IDS, RESOURCE_IDS, type GameState } from "../domain/model.ts";

const CURRENT_KEY = "kingoflords.save.current";
const BACKUP_KEY = "kingoflords.save.backup";

export interface SaveStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export type LoadResult =
  | { kind: "current"; state: GameState }
  | { kind: "backup"; state: GameState; message: string }
  | { kind: "empty" }
  | { kind: "invalid"; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}
function isNonNegativeInteger(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}

export function validateGameState(value: unknown): value is GameState {
  if (!isRecord(value) || value.schemaVersion !== 1) return false;
  if (!isRecord(value.player) || typeof value.player.id !== "string" || typeof value.player.name !== "string") return false;
  if (!isNonNegativeInteger(value.player.createdAt) || !isNonNegativeInteger(value.lastSimulatedAt)) return false;
  if (!isNonNegativeInteger(value.lastSavedAt)) return false;
  if (!Array.isArray(value.buildings) || value.buildings.length !== BUILDING_IDS.length) return false;
  if (!isRecord(value.resources) || !isRecord(value.capacities) || !isRecord(value.productionRemainder)) return false;

  for (const resource of RESOURCE_IDS) {
    if (!isNonNegativeInteger(value.resources[resource])) return false;
    if (!isNonNegativeInteger(value.capacities[resource]) || value.capacities[resource] <= 0) return false;
    if (!isFiniteNonNegative(value.productionRemainder[resource])) return false;
    if (value.resources[resource] > value.capacities[resource] || value.productionRemainder[resource] >= 1) return false;
  }

  const ids = new Set<string>();
  const seenDefinitions = new Set<string>();
  for (const item of value.buildings) {
    if (!isRecord(item) || typeof item.id !== "string" || typeof item.definitionId !== "string") return false;
    if (!(BUILDING_IDS as readonly string[]).includes(item.definitionId)) return false;
    const definition = BUILDINGS[item.definitionId as keyof typeof BUILDINGS];
    if (!Number.isInteger(item.level) || (item.level as number) < 1 || (item.level as number) > definition.maxLevel) return false;
    if (ids.has(item.id) || seenDefinitions.has(item.definitionId)) return false;
    ids.add(item.id);
    seenDefinitions.add(item.definitionId);
  }
  if (seenDefinitions.size !== BUILDING_IDS.length) return false;

  if (value.construction !== null) {
    const job = value.construction;
    if (!isRecord(job) || typeof job.id !== "string" || typeof job.buildingId !== "string") return false;
    if (!isNonNegativeInteger(job.targetLevel) || !isNonNegativeInteger(job.startedAt) || !isNonNegativeInteger(job.completesAt)) return false;
    if (!isNonNegativeInteger(job.durationMs) || (job.durationMs as number) <= 0 || !isRecord(job.cost)) return false;
    if (!ids.has(job.buildingId)) return false;
    for (const [resource, amount] of Object.entries(job.cost)) {
      if (!(RESOURCE_IDS as readonly string[]).includes(resource) || !isFiniteNonNegative(amount)) return false;
    }
    const target = value.buildings.find((item) => isRecord(item) && item.id === job.buildingId);
    if (!target || !isRecord(target)) return false;
    if ((job.startedAt as number) > (value.lastSimulatedAt as number) || job.targetLevel !== (target.level as number) + 1) return false;
    const targetDefinition = BUILDINGS[target.definitionId as keyof typeof BUILDINGS];
    if (!targetDefinition || (job.targetLevel as number) > targetDefinition.maxLevel) return false;
    if ((job.completesAt as number) <= (job.startedAt as number) || (job.completesAt as number) - (job.startedAt as number) !== job.durationMs) return false;
  }
  return true;
}

function parseSave(serialized: string): GameState | null {
  try {
    const parsed: unknown = JSON.parse(serialized);
    return validateGameState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function loadGame(storage: SaveStorage): LoadResult {
  const current = storage.getItem(CURRENT_KEY);
  const backup = storage.getItem(BACKUP_KEY);
  if (current !== null) {
    const state = parseSave(current);
    if (state) return { kind: "current", state };
  }
  if (backup !== null) {
    const state = parseSave(backup);
    if (state) {
      try { storage.setItem(CURRENT_KEY, JSON.stringify(state)); } catch { /* Keep recovered state in memory. */ }
      return { kind: "backup", state, message: "Simpanan utama rusak. Data dipulihkan dari salinan cadangan." };
    }
  }
  if (current === null && backup === null) return { kind: "empty" };
  return { kind: "invalid", message: "Simpanan tidak valid dan tidak ada cadangan yang bisa dipulihkan." };
}

export function saveGame(state: GameState, storage: SaveStorage, now = Date.now()): GameState {
  if (!validateGameState(state)) throw new Error("State game tidak lolos validasi. Simpanan lama dipertahankan.");
  if (!Number.isSafeInteger(now)) throw new Error("Waktu penyimpanan tidak valid.");
  const nextState: GameState = { ...state, lastSavedAt: now };
  const serialized = JSON.stringify(nextState);
  const current = storage.getItem(CURRENT_KEY);
  if (current !== null && parseSave(current) !== null) storage.setItem(BACKUP_KEY, current);
  storage.setItem(CURRENT_KEY, serialized);
  return nextState;
}

export function clearSaveForTests(storage: SaveStorage): void {
  storage.removeItem(CURRENT_KEY);
  storage.removeItem(BACKUP_KEY);
}
export const SAVE_KEYS = { current: CURRENT_KEY, backup: BACKUP_KEY } as const;
