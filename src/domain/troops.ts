import { getTrainingBatchCapacity, getTrainingSpeedBonus, TROOPS, MAX_TROOP_STACK } from "./definitions.ts";
import { resourceCanCover, spendResources } from "./economy.ts";
import { type GameState, type TrainingQuote, type TrainingResult, type TroopId } from "./model.ts";

export function getTrainingQuote(state: GameState, troopId: TroopId, quantity: number): TrainingQuote | null {
  const definition = TROOPS[troopId], batchCapacity = getTrainingBatchCapacity(state);
  if (!definition || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > batchCapacity) return null;
  if (state.troops[troopId] + quantity > MAX_TROOP_STACK) return null;
  const cost = Object.fromEntries(Object.entries(definition.costPerUnit).map(([resource, amount]) => [resource, (amount ?? 0) * quantity])) as TrainingQuote["cost"];
  const speedBonus = getTrainingSpeedBonus(state);
  const durationMs = Math.max(1_000, Math.ceil(definition.baseDurationMs * quantity * (1 - speedBonus / 100)));
  return { quantity, batchCapacity, durationMs, cost };
}
export function beginTraining(state: GameState, troopId: TroopId, quantity: number, now: number): TrainingResult {
  if (!Number.isSafeInteger(now) || now !== state.lastSimulatedAt) return { ok: false, state, reason: "Simulasi harus diperbarui sebelum latihan dimulai." };
  if (state.trainingJob) return { ok: false, state, reason: "Antrean pelatihan sedang digunakan." };
  const definition = TROOPS[troopId];
  if (!definition) return { ok: false, state, reason: "Jenis pasukan tidak ditemukan." };
  const quote = getTrainingQuote(state, troopId, quantity);
  if (!quote) return { ok: false, state, reason: "Jumlah pasukan melewati kapasitas batch atau batas inventori." };
  if (!resourceCanCover(state.resources, quote.cost)) return { ok: false, state, reason: "Resource belum cukup untuk melatih pasukan." };
  const nextState = structuredClone(state);
  nextState.resources = spendResources(nextState.resources, quote.cost);
  nextState.trainingJob = { id: `training:${troopId}:${quantity}:${now}`, troopId, quantity, batchCapacitySnapshot: quote.batchCapacity, startedAt: now, completesAt: now + quote.durationMs, durationMs: quote.durationMs, cost: { ...quote.cost } };
  return { ok: true, state: nextState, quote };
}
export function completeTraining(state: GameState): string | null {
  const job = state.trainingJob;
  if (!job) return null;
  if (state.troops[job.troopId] + job.quantity <= MAX_TROOP_STACK) state.troops[job.troopId] += job.quantity;
  state.trainingJob = null;
  return TROOPS[job.troopId].name;
}
