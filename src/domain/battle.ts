import { MAX_BATTLE_REPORTS, MAX_BATTLE_ROUNDS, MAX_TROOP_STACK } from "./definitions.ts";
import { advanceTime } from "./simulation.ts";
import { TROOP_IDS, type BattleMode, type BattleReport, type BattleResult, type BattleSideResult, type BattleWinner, type FormationId, type GameState, type TroopCounts, type TroopId } from "./model.ts";

interface UnitCombatStats { hp: number; attack: number; defense: number; }
interface FormationDefinition {
  id: FormationId;
  name: string;
  description: string;
  exposure: Record<TroopId, number>;
  attackMultiplier: Partial<Record<TroopId, number>>;
  defenseMultiplier: Partial<Record<TroopId, number>>;
  slots: Record<TroopId, { rank: "front" | "middle" | "back"; x: number }>;
}
export const FORMATIONS: Record<FormationId, FormationDefinition> = {
  "balanced-line": {
    id: "balanced-line", name: "Balanced Line",
    description: "Susunan serbaguna dengan distribusi perlindungan dan tekanan yang merata.",
    exposure: { infantry: 1.2, ranged: 0.95, cavalry: 1, siege: 0.55 },
    attackMultiplier: { infantry: 1.04, ranged: 1.04, cavalry: 1.04, siege: 1.04 },
    defenseMultiplier: { infantry: 1.04, ranged: 1.04, cavalry: 1.04, siege: 1.04 },
    slots: { infantry: { rank: "front", x: 0.28 }, cavalry: { rank: "front", x: 0.72 }, ranged: { rank: "back", x: 0.32 }, siege: { rank: "back", x: 0.68 } },
  },
  "defensive-phalanx": {
    id: "defensive-phalanx", name: "Defensive Phalanx",
    description: "Garis infanteri rapat melindungi unit pendukung. Infanteri lebih tahan, tetapi serangan umum sedikit lebih rendah.",
    exposure: { infantry: 2.05, ranged: 1, cavalry: 0.78, siege: 0.48 },
    attackMultiplier: { infantry: 0.96, ranged: 0.96, cavalry: 0.96, siege: 0.96 },
    defenseMultiplier: { infantry: 1.28, ranged: 1.08, cavalry: 1.08, siege: 1.08 },
    slots: { infantry: { rank: "front", x: 0.5 }, cavalry: { rank: "middle", x: 0.8 }, ranged: { rank: "back", x: 0.3 }, siege: { rank: "back", x: 0.7 } },
  },
  "breakthrough-wedge": {
    id: "breakthrough-wedge", name: "Breakthrough Wedge",
    description: "Kavaleri menjadi ujung tombak untuk menekan barisan belakang, dengan pertahanan formasi yang lebih tipis.",
    exposure: { infantry: 0.95, ranged: 0.95, cavalry: 1.9, siege: 0.5 },
    attackMultiplier: { infantry: 1.02, ranged: 0.98, cavalry: 1.22, siege: 0.96 },
    defenseMultiplier: { infantry: 0.96, ranged: 0.96, cavalry: 1.12, siege: 0.96 },
    slots: { infantry: { rank: "middle", x: 0.28 }, cavalry: { rank: "front", x: 0.5 }, ranged: { rank: "back", x: 0.3 }, siege: { rank: "back", x: 0.7 } },
  },
};

const UNIT_STATS: Record<TroopId, UnitCombatStats> = {
  infantry: { hp: 130, attack: 15, defense: 13 },
  ranged: { hp: 86, attack: 18, defense: 6 },
  cavalry: { hp: 112, attack: 17, defense: 8 },
  siege: { hp: 175, attack: 20, defense: 14 },
};
export const PRACTICE_DEFENDER: TroopCounts = { infantry: 28, ranged: 17, cavalry: 12, siege: 3 };
const MAX_TIMELINE_ENTRIES = 12;

function zeroTroops(): TroopCounts { return { infantry: 0, ranged: 0, cavalry: 0, siege: 0 }; }
function totalTroops(counts: TroopCounts): number { return TROOP_IDS.reduce((sum, id) => sum + counts[id], 0); }
function totalHealth(health: Record<TroopId, number>): number { return TROOP_IDS.reduce((sum, id) => sum + health[id], 0); }
function copyTroops(counts: TroopCounts): TroopCounts { return { infantry: counts.infantry, ranged: counts.ranged, cavalry: counts.cavalry, siege: counts.siege }; }
function createHealth(counts: TroopCounts): Record<TroopId, number> {
  return Object.fromEntries(TROOP_IDS.map(id => [id, counts[id] * UNIT_STATS[id].hp])) as Record<TroopId, number>;
}
function activeUnits(health: Record<TroopId, number>, id: TroopId): number {
  return Math.ceil(health[id] / UNIT_STATS[id].hp);
}
function isCounter(attacker: TroopId, defender: TroopId): boolean {
  return (attacker === "infantry" && defender === "cavalry")
    || (attacker === "cavalry" && defender === "ranged")
    || (attacker === "ranged" && defender === "infantry");
}
function matchupMultiplier(attacker: TroopId, defender: TroopId): number {
  if (isCounter(attacker, defender)) return 1.24;
  if (isCounter(defender, attacker)) return 0.82;
  return 1;
}
function createRandom(seed: number): () => number {
  let value = seed >>> 0;
  if (value === 0) value = 0x9e3779b9;
  return () => {
    value ^= value << 13;
    value ^= value >>> 17;
    value ^= value << 5;
    return (value >>> 0) / 0x1_0000_0000;
  };
}
function chooseTarget(attacker: TroopId, enemyHealth: Record<TroopId, number>, formation: FormationDefinition): TroopId | null {
  let selected: TroopId | null = null, selectedScore = -1;
  for (const candidate of TROOP_IDS) {
    if (enemyHealth[candidate] <= 0) continue;
    const score = formation.exposure[candidate] * matchupMultiplier(attacker, candidate);
    if (score > selectedScore) { selected = candidate; selectedScore = score; }
  }
  return selected;
}
interface DamagePacket { target: TroopId; amount: number; }
function createDamagePackets(
  sourceHealth: Record<TroopId, number>,
  targetHealth: Record<TroopId, number>,
  sourceFormation: FormationDefinition,
  targetFormation: FormationDefinition,
  random: () => number,
): DamagePacket[] {
  const packets: DamagePacket[] = [];
  for (const attacker of TROOP_IDS) {
    const quantity = activeUnits(sourceHealth, attacker);
    if (quantity <= 0) continue;
    const target = chooseTarget(attacker, targetHealth, targetFormation);
    if (!target) continue;
    const attack = UNIT_STATS[attacker].attack;
    const targetDefense = UNIT_STATS[target].defense * (targetFormation.defenseMultiplier[target] ?? 1);
    const variance = 0.9 + random() * 0.2;
    const formationAttack = sourceFormation.attackMultiplier[attacker] ?? 1;
    const counter = matchupMultiplier(attacker, target);
    const rawDamage = attack * quantity * formationAttack * counter * variance * (100 / (100 + targetDefense * 1.5));
    packets.push({ target, amount: Math.max(1, Math.floor(rawDamage)) });
  }
  return packets;
}
function applyPackets(health: Record<TroopId, number>, packets: DamagePacket[]): number {
  let dealt = 0;
  for (const packet of packets) {
    const applied = Math.min(health[packet.target], packet.amount);
    health[packet.target] = Math.max(0, health[packet.target] - applied);
    dealt += applied;
  }
  return dealt;
}
function summarizeSide(initial: TroopCounts, health: Record<TroopId, number>, mode: BattleMode, attackerSide: boolean): BattleSideResult {
  const survivors = zeroTroops(), simulatedWounded = zeroTroops(), simulatedDead = zeroTroops();
  const settledWounded = zeroTroops(), settledDead = zeroTroops();
  for (const id of TROOP_IDS) {
    const hpPerUnit = UNIT_STATS[id].hp;
    const remainingHealth = Math.max(0, health[id]);
    const intact = Math.floor(remainingHealth / hpPerUnit);
    const partial = remainingHealth - intact * hpPerUnit > 0.0001 ? 1 : 0;
    survivors[id] = Math.min(initial[id], intact);
    simulatedWounded[id] = Math.min(initial[id] - survivors[id], partial);
    simulatedDead[id] = Math.max(0, initial[id] - survivors[id] - simulatedWounded[id]);
    if (attackerSide && mode === "field") {
      settledWounded[id] = simulatedWounded[id] + Math.floor(simulatedDead[id] * 0.45);
      settledDead[id] = simulatedDead[id] - Math.floor(simulatedDead[id] * 0.45);
    }
  }
  return { initial: copyTroops(initial), survivors, simulatedWounded, simulatedDead, settledWounded, settledDead };
}
function winnerFromHealth(attacker: Record<TroopId, number>, defender: Record<TroopId, number>): BattleWinner {
  const a = totalHealth(attacker), d = totalHealth(defender);
  if (a <= 0 && d <= 0) return "draw";
  if (d <= 0) return "attacker";
  if (a <= 0) return "defender";
  if (a === d) return "draw";
  return a > d ? "attacker" : "defender";
}

export interface BattleInput {
  id: string;
  seed: number;
  mode: BattleMode;
  formation: FormationId;
  occurredAt: number;
  attacker: TroopCounts;
  defender?: TroopCounts;
}
export function simulateBattle(input: BattleInput): BattleReport {
  if (!input.id || input.id.length > 100 || !Number.isSafeInteger(input.seed) || input.seed < 0 || input.seed > 0xffff_ffff) throw new Error("ID atau seed pertempuran tidak valid.");
  if (!Number.isSafeInteger(input.occurredAt) || input.occurredAt < 0) throw new Error("Waktu pertempuran tidak valid.");
  if (!(input.mode === "drill" || input.mode === "field") || !Object.prototype.hasOwnProperty.call(FORMATIONS, input.formation)) throw new Error("Aturan pertempuran tidak valid.");
  for (const id of TROOP_IDS) {
    if (!Number.isSafeInteger(input.attacker[id]) || input.attacker[id] < 0 || input.attacker[id] > MAX_TROOP_STACK) throw new Error("Komposisi pasukan penyerang tidak valid.");
  }
  const attackerInitial = copyTroops(input.attacker), defenderInitial = copyTroops(input.defender ?? PRACTICE_DEFENDER);
  for (const id of TROOP_IDS) {
    if (!Number.isSafeInteger(defenderInitial[id]) || defenderInitial[id] < 0 || defenderInitial[id] > MAX_TROOP_STACK) throw new Error("Komposisi pasukan defender tidak valid.");
  }
  if (totalTroops(attackerInitial) < 1 || totalTroops(defenderInitial) < 1) throw new Error("Kedua pihak harus memiliki pasukan untuk bertempur.");
  const attackerFormation = FORMATIONS[input.formation], defenderFormation = FORMATIONS["defensive-phalanx"];
  const attackerHealth = createHealth(attackerInitial), defenderHealth = createHealth(defenderInitial), random = createRandom(input.seed);
  const timeline: string[] = [];
  let attackerDamage = 0, defenderDamage = 0, rounds = 0;

  while (rounds < MAX_BATTLE_ROUNDS && totalHealth(attackerHealth) > 0 && totalHealth(defenderHealth) > 0) {
    rounds += 1;
    const attackerPackets = createDamagePackets(attackerHealth, defenderHealth, attackerFormation, defenderFormation, random);
    const defenderPackets = createDamagePackets(defenderHealth, attackerHealth, defenderFormation, attackerFormation, random);
    const damageToDefender = applyPackets(defenderHealth, attackerPackets);
    const damageToAttacker = applyPackets(attackerHealth, defenderPackets);
    attackerDamage += damageToDefender;
    defenderDamage += damageToAttacker;
    if (timeline.length < MAX_TIMELINE_ENTRIES) timeline.push(`Round ${rounds}: pasukan kerajaan memberi ${damageToDefender.toLocaleString("id-ID")} damage, lawan membalas ${damageToAttacker.toLocaleString("id-ID")} damage.`);
  }
  const winner = winnerFromHealth(attackerHealth, defenderHealth);
  const attacker = summarizeSide(attackerInitial, attackerHealth, input.mode, true);
  const defender = summarizeSide(defenderInitial, defenderHealth, input.mode, false);
  timeline.push(winner === "attacker" ? "Barisan lawan runtuh. Kerajaan memenangkan pertempuran." : winner === "defender" ? "Pasukan kerajaan kehilangan momentum. Lawan bertahan." : "Kedua pasukan tidak mampu memaksakan kemenangan.");
  if (rounds === MAX_BATTLE_ROUNDS && totalHealth(attackerHealth) > 0 && totalHealth(defenderHealth) > 0) timeline.push("Batas ronde tercapai. Pemenang ditentukan dari total HP pasukan yang tersisa.");
  return {
    id: input.id, seed: input.seed >>> 0, mode: input.mode, formation: input.formation,
    defenderFormation: defenderFormation.id, occurredAt: input.occurredAt, winner, rounds,
    attackerDamage, defenderDamage, attacker, defender, timeline,
  };
}

export function resolveBattle(state: GameState, formation: FormationId, mode: BattleMode, now: number): BattleResult {
  if (!Number.isSafeInteger(now) || now < 0) return { ok: false, state, reason: "Waktu pertempuran tidak valid." };
  const settled = advanceTime(state, now);
  if (settled.clockRollback) return { ok: false, state, reason: "Jam perangkat mundur. Simulasi pertempuran ditahan." };
  const readyState = settled.state;
  if (readyState.battleSequence >= Number.MAX_SAFE_INTEGER) return { ok: false, state: readyState, reason: "Nomor pertempuran sudah mencapai batas." };
  if (TROOP_IDS.every(id => readyState.troops[id] === 0)) return { ok: false, state: readyState, reason: "Belum ada pasukan siap. Latih pasukan di Barracks terlebih dahulu." };
  const sequence = readyState.battleSequence + 1;
  const seed = ((now >>> 0) ^ Math.imul(sequence, 0x9e3779b1)) >>> 0;
  const safeSeed = seed === 0 ? 0x9e3779b9 : seed;
  const report = simulateBattle({
    id: `battle-${sequence}-${safeSeed.toString(16)}`, seed: safeSeed, mode, formation, occurredAt: now,
    attacker: readyState.troops,
  });
  if (mode === "field") {
    for (const id of TROOP_IDS) {
      const woundedCapacity = Math.max(0, MAX_TROOP_STACK - readyState.woundedTroops[id]);
      const plannedWounded = report.attacker.simulatedWounded[id] + Math.floor(report.attacker.simulatedDead[id] * 0.45);
      report.attacker.settledWounded[id] = Math.min(woundedCapacity, plannedWounded);
      report.attacker.settledDead[id] = report.attacker.simulatedWounded[id] + report.attacker.simulatedDead[id] - report.attacker.settledWounded[id];
    }
  }
  const nextState = structuredClone(readyState);
  if (mode === "field") {
    for (const id of TROOP_IDS) {
      nextState.troops[id] = report.attacker.survivors[id];
      nextState.woundedTroops[id] += report.attacker.settledWounded[id];
    }
  }
  nextState.battleSequence = sequence;
  nextState.battleReports = [...nextState.battleReports, report].slice(-MAX_BATTLE_REPORTS);
  return { ok: true, state: nextState, report };
}
