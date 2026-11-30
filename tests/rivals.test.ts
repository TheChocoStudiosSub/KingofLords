import test from "node:test";
import assert from "node:assert/strict";
import { createNewGame } from "../src/domain/definitions.ts";
import { advanceTime } from "../src/domain/simulation.ts";
import { validateGameState } from "../src/infrastructure/save.ts";

const BASE_TIME = 1_800_000_000_000;
const ONE_DAY = 24 * 60 * 60 * 1_000;

test("a new kingdom starts with four independent rival realms and distinct doctrines", () => {
  const state = createNewGame(BASE_TIME);
  assert.equal(state.schemaVersion, 4);
  assert.equal(state.rivals.length, 4);
  assert.deepEqual(state.rivals.map(rival => rival.id), ["veyra", "kharvoss", "elyndra", "frostmere"]);
  assert.equal(new Set(state.rivals.map(rival => rival.archetype)).size, 4);
  assert.ok(state.rivals.every(rival => rival.troops.infantry + rival.troops.ranged + rival.troops.cavalry + rival.troops.siege > 0));
  assert.ok(validateGameState(state));
});

test("rival kingdoms make deterministic independent decisions during offline simulation", () => {
  const first = advanceTime(createNewGame(BASE_TIME), BASE_TIME + ONE_DAY);
  const second = advanceTime(createNewGame(BASE_TIME), BASE_TIME + ONE_DAY);
  assert.deepEqual(first.state.rivals, second.state.rivals);
  assert.ok(first.rivalDecisions > 0);
  assert.ok(first.state.rivals.every(rival => rival.lastSimulatedAt === BASE_TIME + ONE_DAY));
  assert.ok(first.state.rivals.every(rival => rival.decisionSequence > 0));
  assert.ok(first.state.rivals.some(rival =>
    rival.buildings.some(building => building.level > 1)
    || Object.values(rival.researchLevels).some(level => level > 0)
    || rival.activityLog.some(entry => entry.category === "military" && entry.text.includes("Merekrut")),
  ));
});

test("rival economies never spend below zero or exceed storage capacity", () => {
  const result = advanceTime(createNewGame(BASE_TIME), BASE_TIME + ONE_DAY * 3);
  for (const rival of result.state.rivals) {
    for (const resource of ["food", "timber", "stone", "iron", "gold"] as const) {
      assert.ok(rival.resources[resource] >= 0);
      assert.ok(rival.resources[resource] <= rival.capacities[resource]);
      assert.ok(rival.productionRemainder[resource] >= 0 && rival.productionRemainder[resource] < 1);
    }
    assert.ok(rival.activityLog.length <= 12);
    assert.ok(validateGameState(result.state));
  }
});

test("rival construction, research and training queues settle without changing the player city", () => {
  const state = createNewGame(BASE_TIME);
  const playerBuildings = structuredClone(state.buildings);
  const result = advanceTime(state, BASE_TIME + ONE_DAY);
  assert.deepEqual(result.state.buildings, playerBuildings);
  for (const rival of result.state.rivals) {
    assert.ok(rival.construction === null || rival.construction.completesAt > result.state.lastSimulatedAt);
    assert.ok(rival.researchJob === null || rival.researchJob.completesAt > result.state.lastSimulatedAt);
    assert.ok(rival.trainingJob === null || rival.trainingJob.completesAt > result.state.lastSimulatedAt);
  }
  assert.ok(validateGameState(result.state));
});

test("rival activity history stays bounded after repeated offline catch-up", () => {
  let state = createNewGame(BASE_TIME);
  for (let day = 1; day <= 14; day += 1) {
    state = advanceTime(state, BASE_TIME + day * ONE_DAY).state;
    assert.ok(state.rivals.every(rival => rival.activityLog.length <= 12));
  }
  assert.ok(validateGameState(state));
});
