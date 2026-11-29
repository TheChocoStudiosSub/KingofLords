import { BUILDINGS, findBuilding } from "./definitions.ts";
import { resourceCanCover, spendResources } from "./economy.ts";
import type { GameState, UpgradeQuote, UpgradeResult } from "./model.ts";

export function getUpgradeQuote(state: GameState, buildingInstanceId: string): UpgradeQuote | null {
  const building = findBuilding(state, buildingInstanceId);
  if (!building) return null;
  const definition = BUILDINGS[building.definitionId];
  const targetLevel = building.level + 1;
  if (targetLevel > definition.maxLevel) return null;
  const cost = Object.fromEntries(
    Object.entries(definition.baseCost).map(([resource, baseAmount]) => [resource, Math.ceil((baseAmount ?? 0) * targetLevel)]),
  ) as UpgradeQuote["cost"];
  return { targetLevel, durationMs: definition.baseDurationMs * (targetLevel - 1), cost };
}

export function beginUpgrade(state: GameState, buildingInstanceId: string, now: number): UpgradeResult {
  if (!Number.isSafeInteger(now) || now !== state.lastSimulatedAt) {
    return { ok: false, state, reason: "Simulasi harus diperbarui sebelum konstruksi dimulai." };
  }
  if (state.construction) return { ok: false, state, reason: "Antrean konstruksi sedang digunakan." };
  const building = findBuilding(state, buildingInstanceId);
  if (!building) return { ok: false, state, reason: "Bangunan tidak ditemukan." };
  const quote = getUpgradeQuote(state, buildingInstanceId);
  if (!quote) return { ok: false, state, reason: "Bangunan sudah mencapai level maksimum." };
  if (!resourceCanCover(state.resources, quote.cost)) return { ok: false, state, reason: "Resource belum cukup untuk upgrade ini." };

  const nextState = structuredClone(state);
  nextState.resources = spendResources(nextState.resources, quote.cost);
  nextState.construction = {
    id: `construction:${building.id}:${quote.targetLevel}:${now}`,
    buildingId: building.id, targetLevel: quote.targetLevel, startedAt: now,
    completesAt: now + quote.durationMs, durationMs: quote.durationMs, cost: { ...quote.cost },
  };
  return { ok: true, state: nextState, quote };
}

export function completeConstruction(state: GameState): string | null {
  const job = state.construction;
  if (!job) return null;
  const building = state.buildings.find((item) => item.id === job.buildingId);
  if (!building) {
    state.construction = null;
    return null;
  }
  const definition = BUILDINGS[building.definitionId];
  if (building.level < job.targetLevel && job.targetLevel <= definition.maxLevel) building.level = job.targetLevel;
  state.construction = null;
  return definition.name;
}
