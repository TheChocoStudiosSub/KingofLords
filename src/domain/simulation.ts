import { completeConstruction } from "./construction.ts";
import { MAX_OFFLINE_MS } from "./definitions.ts";
import { settleProduction } from "./economy.ts";
import type { AdvanceResult, GameState } from "./model.ts";

export function advanceTime(input: GameState, requestedNow = Date.now()): AdvanceResult {
  const state = structuredClone(input);
  const lastSimulatedAt = state.lastSimulatedAt;
  if (!Number.isSafeInteger(requestedNow) || requestedNow < lastSimulatedAt) {
    return { state, completedBuildingNames: [], offlineMs: 0, clockRollback: true, catchupCapped: false };
  }

  const elapsedMs = requestedNow - lastSimulatedAt;
  const catchupCapped = elapsedMs > MAX_OFFLINE_MS;
  const simulationStart = catchupCapped ? requestedNow - MAX_OFFLINE_MS : lastSimulatedAt;
  const completedBuildingNames: string[] = [];
  let cursor = simulationStart;

  if (state.construction && state.construction.completesAt <= cursor) {
    const completed = completeConstruction(state);
    if (completed) completedBuildingNames.push(completed);
  }
  while (state.construction && state.construction.completesAt <= requestedNow) {
    const completionAt = Math.max(cursor, state.construction.completesAt);
    settleProduction(state, cursor, completionAt);
    cursor = completionAt;
    const completed = completeConstruction(state);
    if (completed) completedBuildingNames.push(completed);
  }
  settleProduction(state, cursor, requestedNow);
  state.lastSimulatedAt = requestedNow;
  return { state, completedBuildingNames, offlineMs: elapsedMs, clockRollback: false, catchupCapped };
}
