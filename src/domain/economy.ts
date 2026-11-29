import { getProductionRates, HOUR_MS } from "./definitions.ts";
import { RESOURCE_IDS, type GameState, type ResourceId } from "./model.ts";

export function settleProduction(state: GameState, from: number, to: number): void {
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return;
  const elapsedMs = to - from;
  const rates = getProductionRates(state);
  for (const resource of RESOURCE_IDS) {
    const current = state.resources[resource];
    const capacity = state.capacities[resource];
    if (current >= capacity || rates[resource] <= 0) {
      state.productionRemainder[resource] = 0;
      continue;
    }
    const exactProduction = (rates[resource] * elapsedMs) / HOUR_MS + state.productionRemainder[resource];
    const wholeProduction = Math.floor(exactProduction + Number.EPSILON);
    const nextAmount = Math.min(capacity, current + wholeProduction);
    state.resources[resource] = nextAmount;
    state.productionRemainder[resource] = nextAmount >= capacity ? 0 : exactProduction - wholeProduction;
  }
}

export function resourceCanCover(resources: GameState["resources"], cost: Partial<Record<ResourceId, number>>): boolean {
  return Object.entries(cost).every(([resource, amount]) => {
    const id = resource as ResourceId;
    return Number.isFinite(amount) && (amount ?? 0) >= 0 && resources[id] >= (amount ?? 0);
  });
}

export function spendResources(resources: GameState["resources"], cost: Partial<Record<ResourceId, number>>): GameState["resources"] {
  const next = { ...resources };
  for (const [resource, amount] of Object.entries(cost)) {
    const id = resource as ResourceId;
    next[id] -= amount ?? 0;
  }
  return next;
}
