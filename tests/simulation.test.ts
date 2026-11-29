import test from "node:test";
import assert from "node:assert/strict";
import { createNewGame, BUILDINGS, HOUR_MS, MAX_OFFLINE_MS, getProductionRates } from "../src/domain/definitions.ts";
import { beginUpgrade, getUpgradeQuote } from "../src/domain/construction.ts";
import { beginResearch } from "../src/domain/research.ts";
import { beginTraining } from "../src/domain/troops.ts";
import { advanceTime } from "../src/domain/simulation.ts";
import type { GameState } from "../src/domain/model.ts";

const BASE_TIME = 1_800_000_000_000;
function startFarmUpgrade(state: GameState): GameState { const result = beginUpgrade(state, "building-farmstead", BASE_TIME); assert.equal(result.ok, true); return result.state; }

test("new game starts with all first-slice buildings and empty research and troop rosters", () => {
  const state = createNewGame(BASE_TIME);
  assert.equal(state.buildings.length, Object.keys(BUILDINGS).length); assert.equal(state.lastSimulatedAt, BASE_TIME);
  assert.equal(state.construction, null); assert.equal(state.researchJob, null); assert.equal(state.trainingJob, null);
  assert.equal(state.resources.food, 720); assert.equal(state.troops.infantry, 0);
});

test("production accrues from timestamps and preserves fractional remainder", () => {
  const state = createNewGame(BASE_TIME), halfHour = advanceTime(state, BASE_TIME + HOUR_MS / 2).state;
  assert.equal(halfHour.resources.food, 810); assert.equal(halfHour.productionRemainder.food, 0);
  const oneSecond = advanceTime(state, BASE_TIME + 1_000).state;
  assert.equal(oneSecond.resources.food, 720); assert.ok(Math.abs(oneSecond.productionRemainder.food - 0.05) < 1e-9);
  const twoSeconds = advanceTime(oneSecond, BASE_TIME + 2_000).state;
  assert.equal(twoSeconds.resources.food, 720); assert.ok(Math.abs(twoSeconds.productionRemainder.food - 0.1) < 1e-9);
});

test("floating-point rounding never stores a negative production remainder", () => {
  const state = createNewGame(BASE_TIME); state.productionRemainder.food = 0.9999499999999999;
  const result = advanceTime(state, BASE_TIME + 1_000).state;
  assert.ok(result.productionRemainder.food >= 0); assert.ok(result.productionRemainder.food < 1);
});

test("production stops at capacity and clears unused fractional production", () => {
  const state = createNewGame(BASE_TIME); state.resources.food = state.capacities.food - 10; state.productionRemainder.food = 0.8;
  const result = advanceTime(state, BASE_TIME + HOUR_MS).state;
  assert.equal(result.resources.food, result.capacities.food); assert.equal(result.productionRemainder.food, 0);
});

test("upgrade pays once, creates one queue item, and blocks concurrent construction", () => {
  const state = createNewGame(BASE_TIME), quote = getUpgradeQuote(state, "building-farmstead"); assert.ok(quote);
  const beforeTimber = state.resources.timber, result = beginUpgrade(state, "building-farmstead", BASE_TIME);
  assert.equal(result.ok, true); if (!result.ok) return;
  assert.equal(result.state.resources.timber, beforeTimber - quote.cost.timber!);
  assert.equal(result.state.construction?.targetLevel, 2);
  assert.equal(result.state.buildings.find((item) => item.id === "building-farmstead")?.level, 1);
  const second = beginUpgrade(result.state, "building-timber-yard", BASE_TIME);
  assert.equal(second.ok, false); if (!second.ok) assert.match(second.reason, /Antrean/);
});

test("construction completion splits production at the exact completion timestamp", () => {
  const state = startFarmUpgrade(createNewGame(BASE_TIME)); const completesAt = state.construction!.completesAt;
  assert.equal(completesAt - BASE_TIME, BUILDINGS.farmstead.baseDurationMs);
  const result = advanceTime(state, BASE_TIME + HOUR_MS);
  assert.equal(result.state.buildings.find((item) => item.id === "building-farmstead")?.level, 2);
  assert.equal(result.state.construction, null); assert.equal(result.completedBuildingNames.length, 1);
  assert.equal(result.completedBuildingNames[0], "Farmstead"); assert.equal(result.state.resources.food, 720 + 359);
});

test("completed construction is settled exactly once", () => {
  const state = startFarmUpgrade(createNewGame(BASE_TIME)), completionTime = state.construction!.completesAt;
  const first = advanceTime(state, completionTime), foodAfterFirst = first.state.resources.food;
  const second = advanceTime(first.state, completionTime);
  assert.equal(first.completedBuildingNames.length, 1); assert.equal(second.completedBuildingNames.length, 0);
  assert.equal(second.state.resources.food, foodAfterFirst); assert.equal(second.state.buildings.find((item) => item.id === "building-farmstead")?.level, 2);
});

test("clock rollback does not move the simulation timestamp or grant resources", () => {
  const state = advanceTime(createNewGame(BASE_TIME), BASE_TIME + 20_000).state, result = advanceTime(state, BASE_TIME + 10_000);
  assert.equal(result.clockRollback, true); assert.equal(result.state.lastSimulatedAt, BASE_TIME + 20_000); assert.equal(result.state.resources.food, state.resources.food);
});

test("offline catch-up is capped to seven days", () => {
  const state = createNewGame(BASE_TIME), result = advanceTime(state, BASE_TIME + MAX_OFFLINE_MS + HOUR_MS);
  assert.equal(result.catchupCapped, true); assert.equal(result.offlineMs, MAX_OFFLINE_MS + HOUR_MS);
  assert.equal(result.state.lastSimulatedAt, BASE_TIME + MAX_OFFLINE_MS + HOUR_MS); assert.ok(result.state.resources.food <= result.state.capacities.food);
});

test("upgrade rejects a future start time until offline production has been settled", () => {
  const state = createNewGame(BASE_TIME), result = beginUpgrade(state, "building-farmstead", BASE_TIME + 1_000);
  assert.equal(result.ok, false); assert.equal(result.state.resources.timber, state.resources.timber); assert.equal(result.state.construction, null);
  if (!result.ok) assert.match(result.reason, /Simulasi harus diperbarui/);
});

test("insufficient construction resources do not create a job or partially deduct costs", () => {
  const state = createNewGame(BASE_TIME); state.resources.timber = 0; const before = { ...state.resources };
  const result = beginUpgrade(state, "building-farmstead", BASE_TIME);
  assert.equal(result.ok, false); assert.deepEqual(result.state.resources, before); assert.equal(result.state.construction, null);
});

test("research completion applies its production bonus only after its completion timestamp", () => {
  const state = createNewGame(BASE_TIME), result = beginResearch(state, "agriculture", BASE_TIME);
  assert.equal(result.ok, true); if (!result.ok) return;
  const completedAt = result.state.researchJob!.completesAt;
  assert.equal(getProductionRates(result.state).food, 180);
  const settled = advanceTime(result.state, BASE_TIME + HOUR_MS);
  assert.equal(settled.completedResearchNames[0], "Agricultural Stewardship");
  assert.equal(settled.state.researchLevels.agriculture, 1); assert.equal(getProductionRates(settled.state).food, 198);
  assert.equal(settled.state.resources.food, 917); assert.ok(settled.state.productionRemainder.food > 0.8 && settled.state.productionRemainder.food < 0.9);
  assert.ok(completedAt > BASE_TIME);
});

test("research requires its Academy level and research queue accepts only one job", () => {
  const state = createNewGame(BASE_TIME);
  assert.equal(beginResearch(state, "metallurgy", BASE_TIME).ok, false);
  const first = beginResearch(state, "agriculture", BASE_TIME); assert.equal(first.ok, true); if (!first.ok) return;
  assert.equal(beginResearch(first.state, "forestry", BASE_TIME).ok, false);
  first.state.buildings.find((building) => building.definitionId === "academy")!.level = 2;
  const second = beginResearch({ ...first.state, researchJob: null }, "metallurgy", BASE_TIME);
  assert.equal(second.ok, true);
});

test("training spends the batch cost once and adds troops only when the timer completes", () => {
  const state = createNewGame(BASE_TIME), beforeFood = state.resources.food;
  const result = beginTraining(state, "infantry", 10, BASE_TIME);
  assert.equal(result.ok, true); if (!result.ok) return;
  assert.equal(result.quote.durationMs, 30_000); assert.equal(result.state.resources.food, beforeFood - 80);
  assert.equal(result.state.troops.infantry, 0);
  const settled = advanceTime(result.state, result.state.trainingJob!.completesAt);
  assert.equal(settled.completedTrainingNames[0], "Infantry"); assert.equal(settled.state.troops.infantry, 10);
  assert.equal(settled.state.trainingJob, null);
});

test("training respects Barracks batch capacity and has its own single queue", () => {
  const state = createNewGame(BASE_TIME);
  assert.equal(beginTraining(state, "infantry", 51, BASE_TIME).ok, false);
  const first = beginTraining(state, "ranged", 20, BASE_TIME); assert.equal(first.ok, true); if (!first.ok) return;
  assert.equal(beginTraining(first.state, "cavalry", 1, BASE_TIME).ok, false);
});

test("military doctrine shortens only the duration of a newly started training batch", () => {
  const state = createNewGame(BASE_TIME); state.researchLevels["military-doctrine"] = 2;
  const quote = beginTraining(state, "infantry", 10, BASE_TIME);
  assert.equal(quote.ok, true); if (!quote.ok) return;
  assert.equal(quote.quote.durationMs, 27_000); assert.equal(quote.state.trainingJob!.durationMs, 27_000);
});

test("chronological simulation completes research and training while offline", () => {
  const state = createNewGame(BASE_TIME), researched = beginResearch(state, "agriculture", BASE_TIME);
  assert.equal(researched.ok, true); if (!researched.ok) return;
  const trained = beginTraining(researched.state, "infantry", 5, BASE_TIME);
  assert.equal(trained.ok, true); if (!trained.ok) return;
  const final = advanceTime(trained.state, BASE_TIME + HOUR_MS);
  assert.equal(final.state.researchLevels.agriculture, 1); assert.equal(final.state.troops.infantry, 5);
  assert.deepEqual(final.completedTrainingNames, ["Infantry"]); assert.deepEqual(final.completedResearchNames, ["Agricultural Stewardship"]);
  assert.equal(final.state.researchJob, null); assert.equal(final.state.trainingJob, null);
});
