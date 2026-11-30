import { completeConstruction } from "./construction.ts";
import { MAX_OFFLINE_MS } from "./definitions.ts";
import { settleProduction } from "./economy.ts";
import { completeResearch } from "./research.ts";
import { completeTraining } from "./troops.ts";
import type { AdvanceResult, GameState } from "./model.ts";
import { advanceRivals } from "./rivals.ts";

export function advanceTime(input: GameState, requestedNow = Date.now()): AdvanceResult {
  const state = structuredClone(input);
  const lastSimulatedAt = state.lastSimulatedAt;
  if (!Number.isSafeInteger(requestedNow) || requestedNow < lastSimulatedAt) {
    return { state, completedBuildingNames: [], completedResearchNames: [], completedTrainingNames: [], offlineMs: 0, clockRollback: true, catchupCapped: false, rivalDecisions: 0 };
  }

  const elapsedMs = requestedNow - lastSimulatedAt;
  const catchupCapped = elapsedMs > MAX_OFFLINE_MS;
  const simulationStart = catchupCapped ? requestedNow - MAX_OFFLINE_MS : lastSimulatedAt;
  const completedBuildingNames: string[] = [], completedResearchNames: string[] = [], completedTrainingNames: string[] = [];
  let cursor = simulationStart;

  // Jobs sharing a completion time settle in this deterministic order: construction, research, training.
  while (true) {
    const dueTimes = [state.construction?.completesAt, state.researchJob?.completesAt, state.trainingJob?.completesAt]
      .filter((time): time is number => time !== undefined && time <= requestedNow);
    if (dueTimes.length === 0) break;
    const eventAt = Math.max(cursor, Math.min(...dueTimes));
    settleProduction(state, cursor, eventAt);
    cursor = eventAt;

    if (state.construction && state.construction.completesAt <= cursor) {
      const completed = completeConstruction(state);
      if (completed) completedBuildingNames.push(completed);
    }
    if (state.researchJob && state.researchJob.completesAt <= cursor) {
      const completed = completeResearch(state);
      if (completed) completedResearchNames.push(completed);
    }
    if (state.trainingJob && state.trainingJob.completesAt <= cursor) {
      const completed = completeTraining(state);
      if (completed) completedTrainingNames.push(completed);
    }
  }

  settleProduction(state, cursor, requestedNow);
  const rivalDecisions = advanceRivals(state.rivals, simulationStart, requestedNow);
  state.lastSimulatedAt = requestedNow;
  return { state, completedBuildingNames, completedResearchNames, completedTrainingNames, offlineMs: elapsedMs, clockRollback: false, catchupCapped, rivalDecisions };
}
