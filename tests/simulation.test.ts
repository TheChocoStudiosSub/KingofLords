import test from "node:test";
import assert from "node:assert/strict";
import { createNewGame, BUILDINGS, HOUR_MS, MAX_OFFLINE_MS } from "../src/domain/definitions.ts";
import { beginUpgrade, getUpgradeQuote } from "../src/domain/construction.ts";
import { advanceTime } from "../src/domain/simulation.ts";
import type { GameState } from "../src/domain/model.ts";

const BASE_TIME = 1_800_000_000_000;
function startFarmUpgrade(state: GameState, startedAt = BASE_TIME): GameState {
  const result = beginUpgrade(state, "building-farmstead", startedAt); assert.equal(result.ok, true); return result.state;
}

test("new game starts with one instance of every first-slice building", () => {
  const state = createNewGame(BASE_TIME);
  assert.equal(state.buildings.length, Object.keys(BUILDINGS).length); assert.equal(state.lastSimulatedAt, BASE_TIME);
  assert.equal(state.construction, null); assert.equal(state.resources.food, 720);
});

test("production accrues from timestamps and preserves fractional remainder", () => {
  const state = createNewGame(BASE_TIME); const halfHour = advanceTime(state, BASE_TIME + HOUR_MS / 2).state;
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
  const state = createNewGame(BASE_TIME); const quote = getUpgradeQuote(state, "building-farmstead"); assert.ok(quote);
  const beforeTimber = state.resources.timber; const result = beginUpgrade(state, "building-farmstead", BASE_TIME);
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
  const state = startFarmUpgrade(createNewGame(BASE_TIME)); const completionTime = state.construction!.completesAt;
  const first = advanceTime(state, completionTime); const foodAfterFirst = first.state.resources.food;
  const second = advanceTime(first.state, completionTime);
  assert.equal(first.completedBuildingNames.length, 1); assert.equal(second.completedBuildingNames.length, 0);
  assert.equal(second.state.resources.food, foodAfterFirst);
  assert.equal(second.state.buildings.find((item) => item.id === "building-farmstead")?.level, 2);
});

test("clock rollback does not move the simulation timestamp or grant resources", () => {
  const state = advanceTime(createNewGame(BASE_TIME), BASE_TIME + 20_000).state;
  const result = advanceTime(state, BASE_TIME + 10_000);
  assert.equal(result.clockRollback, true); assert.equal(result.state.lastSimulatedAt, BASE_TIME + 20_000);
  assert.equal(result.state.resources.food, state.resources.food);
});

test("offline catch-up is capped to seven days", () => {
  const state = createNewGame(BASE_TIME); const result = advanceTime(state, BASE_TIME + MAX_OFFLINE_MS + HOUR_MS);
  assert.equal(result.catchupCapped, true); assert.equal(result.offlineMs, MAX_OFFLINE_MS + HOUR_MS);
  assert.equal(result.state.lastSimulatedAt, BASE_TIME + MAX_OFFLINE_MS + HOUR_MS);
  assert.ok(result.state.resources.food <= result.state.capacities.food);
});

test("upgrade rejects a future start time until offline production has been settled", () => {
  const state = createNewGame(BASE_TIME); const result = beginUpgrade(state, "building-farmstead", BASE_TIME + 1_000);
  assert.equal(result.ok, false); assert.equal(result.state.resources.timber, state.resources.timber); assert.equal(result.state.construction, null);
  if (!result.ok) assert.match(result.reason, /Simulasi harus diperbarui/);
});

test("insufficient resources do not create a job or partially deduct costs", () => {
  const state = createNewGame(BASE_TIME); state.resources.timber = 0; const before = { ...state.resources };
  const result = beginUpgrade(state, "building-farmstead", BASE_TIME);
  assert.equal(result.ok, false); assert.deepEqual(result.state.resources, before); assert.equal(result.state.construction, null);
});
