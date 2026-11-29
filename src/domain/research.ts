import { getBuildingLevel, RESEARCH } from "./definitions.ts";
import { resourceCanCover, spendResources } from "./economy.ts";
import { type GameState, type ResearchId, type ResearchQuote, type ResearchResult } from "./model.ts";

export function getResearchQuote(state: GameState, researchId: ResearchId): ResearchQuote | null {
  const definition = RESEARCH[researchId];
  if (!definition || getBuildingLevel(state, "academy") < definition.requiredAcademyLevel) return null;
  const targetLevel = state.researchLevels[researchId] + 1;
  if (targetLevel > definition.maxLevel) return null;
  const cost = Object.fromEntries(Object.entries(definition.baseCost).map(([resource, amount]) => [resource, Math.ceil((amount ?? 0) * targetLevel)])) as ResearchQuote["cost"];
  return { targetLevel, durationMs: definition.baseDurationMs * targetLevel, cost };
}
export function beginResearch(state: GameState, researchId: ResearchId, now: number): ResearchResult {
  if (!Number.isSafeInteger(now) || now !== state.lastSimulatedAt) return { ok: false, state, reason: "Simulasi harus diperbarui sebelum riset dimulai." };
  if (state.researchJob) return { ok: false, state, reason: "Antrean riset sedang digunakan." };
  const definition = RESEARCH[researchId], quote = getResearchQuote(state, researchId);
  if (!definition) return { ok: false, state, reason: "Riset tidak ditemukan." };
  if (!quote) return { ok: false, state, reason: `Riset membutuhkan Academy level ${definition.requiredAcademyLevel} atau level maksimumnya sudah tercapai.` };
  if (!resourceCanCover(state.resources, quote.cost)) return { ok: false, state, reason: "Resource belum cukup untuk memulai riset." };
  const nextState = structuredClone(state);
  nextState.resources = spendResources(nextState.resources, quote.cost);
  nextState.researchJob = { id: `research:${researchId}:${quote.targetLevel}:${now}`, researchId, targetLevel: quote.targetLevel, startedAt: now, completesAt: now + quote.durationMs, durationMs: quote.durationMs, cost: { ...quote.cost } };
  return { ok: true, state: nextState, quote };
}
export function completeResearch(state: GameState): string | null {
  const job = state.researchJob;
  if (!job) return null;
  const definition = RESEARCH[job.researchId];
  if (!definition || getBuildingLevel(state, "academy") < definition.requiredAcademyLevel || state.researchLevels[job.researchId] + 1 !== job.targetLevel) { state.researchJob = null; return null; }
  state.researchLevels[job.researchId] = job.targetLevel;
  state.researchJob = null;
  return definition.name;
}
