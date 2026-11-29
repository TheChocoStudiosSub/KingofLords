import test from "node:test";
import assert from "node:assert/strict";
import { createNewGame } from "../src/domain/definitions.ts";
import { FORMATIONS, resolveBattle, simulateBattle } from "../src/domain/battle.ts";
import type { TroopCounts } from "../src/domain/model.ts";

const BASE_TIME = 1_800_000_000_000;
const ATTACKER: TroopCounts = { infantry: 42, ranged: 22, cavalry: 15, siege: 4 };
const DEFENDER: TroopCounts = { infantry: 28, ranged: 17, cavalry: 12, siege: 3 };

test("same battle snapshot and seed always produce the same report", () => {
  const input = { id: "deterministic-001", seed: 0x1234abcd, mode: "drill" as const, formation: "balanced-line" as const, occurredAt: BASE_TIME, attacker: ATTACKER, defender: DEFENDER };
  assert.deepEqual(simulateBattle(input), simulateBattle(input));
});

test("formation definitions include explicit slots, exposure and stat modifiers", () => {
  for (const formation of Object.values(FORMATIONS)) {
    assert.equal(Object.keys(formation.slots).length, 4);
    assert.equal(Object.keys(formation.exposure).length, 4);
    assert.ok(Object.values(formation.exposure).every(value => value > 0));
  }
  assert.ok((FORMATIONS["defensive-phalanx"].defenseMultiplier.infantry ?? 1) > (FORMATIONS["balanced-line"].defenseMultiplier.infantry ?? 1));
  assert.ok((FORMATIONS["breakthrough-wedge"].attackMultiplier.cavalry ?? 1) > (FORMATIONS["balanced-line"].attackMultiplier.cavalry ?? 1));
});

test("empty armies and invalid seeds are rejected before simulation", () => {
  assert.throws(() => simulateBattle({ id: "empty", seed: 1, mode: "drill", formation: "balanced-line", occurredAt: BASE_TIME, attacker: { infantry: 0, ranged: 0, cavalry: 0, siege: 0 }, defender: DEFENDER }), /harus memiliki pasukan/);
  assert.throws(() => simulateBattle({ id: "bad-seed", seed: -1, mode: "drill", formation: "balanced-line", occurredAt: BASE_TIME, attacker: ATTACKER, defender: DEFENDER }), /seed/);
  assert.throws(() => simulateBattle({ id: "bad-defender", seed: 2, mode: "drill", formation: "balanced-line", occurredAt: BASE_TIME, attacker: ATTACKER, defender: { ...DEFENDER, infantry: -1 } }), /defender tidak valid/);
  assert.throws(() => simulateBattle({ id: "x".repeat(101), seed: 2, mode: "drill", formation: "balanced-line", occurredAt: BASE_TIME, attacker: ATTACKER, defender: DEFENDER }), /ID atau seed/);
});

test("drill reports simulated casualties but never consumes real troops", () => {
  const state = createNewGame(BASE_TIME);
  Object.assign(state.troops, ATTACKER);
  const result = resolveBattle(state, "defensive-phalanx", "drill", BASE_TIME + 1_000);
  assert.equal(result.ok, true); if (!result.ok) return;
  assert.deepEqual(result.state.troops, ATTACKER);
  assert.deepEqual(result.state.woundedTroops, { infantry: 0, ranged: 0, cavalry: 0, siege: 0 });
  assert.equal(result.report.mode, "drill");
  for (const id of Object.keys(ATTACKER) as (keyof TroopCounts)[]) {
    assert.equal(result.report.attacker.settledWounded[id], 0);
    assert.equal(result.report.attacker.settledDead[id], 0);
  }
  assert.equal(result.state.battleReports.length, 1);
  assert.equal(result.state.battleSequence, 1);
});

test("field settlement conserves every troop between survivors, wounded and dead", () => {
  const state = createNewGame(BASE_TIME);
  Object.assign(state.troops, ATTACKER);
  const result = resolveBattle(state, "breakthrough-wedge", "field", BASE_TIME + 1_000);
  assert.equal(result.ok, true); if (!result.ok) return;
  for (const id of Object.keys(ATTACKER) as (keyof TroopCounts)[]) {
    assert.equal(result.state.troops[id] + result.state.woundedTroops[id] + result.report.attacker.settledDead[id], ATTACKER[id]);
    assert.ok(result.state.woundedTroops[id] <= 50_000);
  }
  assert.equal(result.report.mode, "field");
  assert.deepEqual(result.state.troops, result.report.attacker.survivors);
});

test("full wounded storage converts overflow to permanent losses instead of exceeding the cap", () => {
  const state = createNewGame(BASE_TIME);
  Object.assign(state.troops, ATTACKER);
  state.woundedTroops.infantry = 50_000;
  const result = resolveBattle(state, "balanced-line", "field", BASE_TIME + 1_000);
  assert.equal(result.ok, true); if (!result.ok) return;
  assert.equal(result.state.woundedTroops.infantry, 50_000);
  assert.equal(result.report.attacker.settledWounded.infantry, 0);
  assert.equal(result.report.attacker.settledWounded.infantry + result.report.attacker.settledDead.infantry,
    result.report.attacker.simulatedWounded.infantry + result.report.attacker.simulatedDead.infantry);
});

test("battle command rejects empty garrisons and clock rollback", () => {
  const empty = createNewGame(BASE_TIME), noArmy = resolveBattle(empty, "balanced-line", "drill", BASE_TIME + 1);
  assert.equal(noArmy.ok, false);
  const armed = createNewGame(BASE_TIME); Object.assign(armed.troops, ATTACKER);
  const rollback = resolveBattle(armed, "balanced-line", "drill", BASE_TIME - 1);
  assert.equal(rollback.ok, false); assert.equal(rollback.state.battleSequence, 0);
});
