import test from "node:test";
import assert from "node:assert/strict";
import { createNewGame } from "../src/domain/definitions.ts";
import { loadGame, saveGame, SAVE_KEYS, type SaveStorage } from "../src/infrastructure/save.ts";

class MemoryStorage implements SaveStorage {
  private readonly values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
  removeItem(key: string): void { this.values.delete(key); }
}
const BASE_TIME = 1_800_000_000_000;

test("a valid v2 save can be written and loaded", () => {
  const storage = new MemoryStorage(), state = createNewGame(BASE_TIME), saved = saveGame(state, storage, BASE_TIME + 1), loaded = loadGame(storage);
  assert.equal(saved.lastSavedAt, BASE_TIME + 1); assert.equal(loaded.kind, "current");
  if (loaded.kind === "current") { assert.equal(loaded.state.player.id, "player-local-001"); assert.equal(loaded.state.resources.timber, 950); assert.equal(loaded.state.schemaVersion, 2); }
});

test("v1 saves migrate without losing existing buildings, resources or construction", () => {
  const storage = new MemoryStorage(), state = createNewGame(BASE_TIME);
  state.construction = { id: "old-job", buildingId: "building-farmstead", targetLevel: 2, startedAt: BASE_TIME, completesAt: BASE_TIME + 18_000, durationMs: 18_000, cost: { timber: 110, stone: 40 } };
  const legacy: Record<string, unknown> = JSON.parse(JSON.stringify(state));
  legacy.schemaVersion = 1; delete legacy.researchLevels; delete legacy.researchJob; delete legacy.troops; delete legacy.trainingJob;
  storage.setItem(SAVE_KEYS.current, JSON.stringify(legacy));
  const loaded = loadGame(storage);
  assert.equal(loaded.kind, "current");
  if (loaded.kind === "current") {
    assert.equal(loaded.migrated, true); assert.equal(loaded.state.schemaVersion, 2);
    assert.equal(loaded.state.resources.food, 720); assert.equal(loaded.state.construction?.id, "old-job");
    assert.equal(loaded.state.researchLevels.agriculture, 0); assert.equal(loaded.state.troops.infantry, 0);
  }
  const persisted = JSON.parse(storage.getItem(SAVE_KEYS.current) ?? "null"); assert.equal(persisted.schemaVersion, 2);
});

test("corrupt primary save recovers from the last valid backup", () => {
  const storage = new MemoryStorage(), first = createNewGame(BASE_TIME); saveGame(first, storage, BASE_TIME + 1);
  const second = createNewGame(BASE_TIME + 10); second.resources.food = 1_100; saveGame(second, storage, BASE_TIME + 11);
  storage.setItem(SAVE_KEYS.current, "{ definitely not json"); const loaded = loadGame(storage);
  assert.equal(loaded.kind, "backup"); if (loaded.kind === "backup") assert.equal(loaded.state.resources.food, 720);
  assert.notEqual(storage.getItem(SAVE_KEYS.current), "{ definitely not json");
});

test("save rejects invalid state without overwriting a known-good save", () => {
  const storage = new MemoryStorage(), good = createNewGame(BASE_TIME); saveGame(good, storage, BASE_TIME + 1);
  const before = storage.getItem(SAVE_KEYS.current), invalid = structuredClone(good); invalid.resources.food = -20;
  assert.throws(() => saveGame(invalid, storage, BASE_TIME + 2), /tidak lolos validasi/);
  assert.equal(storage.getItem(SAVE_KEYS.current), before);
});

test("save rejects research levels that are locked by the current Academy level", () => {
  const storage = new MemoryStorage(), invalid = createNewGame(BASE_TIME); invalid.researchLevels.metallurgy = 1;
  assert.throws(() => saveGame(invalid, storage, BASE_TIME + 1), /tidak lolos validasi/);
  assert.equal(storage.getItem(SAVE_KEYS.current), null);
});

test("an empty storage is reported as a new game", () => { assert.equal(loadGame(new MemoryStorage()).kind, "empty"); });
