# KingofLords — Rival AI Rules 0.1

**Scope:** Persistent rival kingdoms for the offline single-player world. These are local rule-based agents, not multiplayer clients, remote players, or language-model personas.

## 1. World roster

The initial world contains four independent rival kingdoms:

| Kingdom | Ruler | Doctrine | Strategic tendency |
|---|---|---|---|
| Veyra | Duke Aldric Vale | Balanced | Keeps economy, research and army growth in proportion |
| Kharvoss | Marshal Draven | Warlord | Prioritizes Barracks, iron, military doctrine and cavalry |
| Elyndra | Magister Seraphine | Scholar | Prioritizes Academy and economic research |
| Frostmere | Queen Isolde | Sentinel | Prioritizes Keep, stone, infantry and defensive preparation |

Each rival is created with its own resource ledger, seven building instances, research levels, ready/wounded troops, construction/research/training queues, production remainders, deterministic random seed, decision counter, next-think timestamp and bounded activity history.

## 2. Human-like management loop

A rival does not perform every action on every simulation tick. It waits for its next decision time, reviews available actions and picks one weighted by its strategic profile. A small share of turns are planning/observation periods with no resource spend or queue start.

Decision intervals vary deterministically between 16 and 42 minutes. Each kingdom has a separate seeded random stream, so their timing and choices do not stay synchronized. The stream is deterministic for repeatable tests and reproducible saves.

The available management actions are:

- Upgrade one building when the construction queue is free and resources cover the full price.
- Start one research project when the Academy prerequisite, research queue and resources allow it.
- Recruit one troop batch when the training queue, Barracks capacity, target composition and resources permit it.
- Wait, observe or plan when no sensible action can be committed.

A rival has separate construction, research and training queues, so different categories can progress at the same time. Job costs and durations are snapshotted when an action starts.

## 3. Fairness and economy

Rivals use the same central building, research and troop definitions as the player. They use the same per-level construction costs/durations, research unlocks and durations, production rates, capacity limits, Barracks batch capacity, troop unit costs, training times and Military Doctrine effect.

No rival receives free resources from decisions, instant job completion, or extra troop copies. Initial resource/troop balances and starting building levels are explicit scenario seeds, not recurring bonuses. Production and job completion are settled chronologically.

The AI's target army size and action priorities are profile data, not hidden combat-stat multipliers. Higher army targets mean it may keep recruiting longer, but it still pays normal costs and waits for training to finish.

## 4. Offline time and persistence

Rivals advance through the same timestamp-driven simulation as the player. When the app is closed, their elapsed time is processed on the next load, subject to the existing seven-day offline catch-up cap and clock-rollback protection.

Save schema v4 stores all rival state. Existing schema v1, v2 and v3 player saves migrate to v4 by adding a fresh set of rival realms at the prior save timestamp; existing player buildings, resources, research, troops, wounded reserve, active jobs and battle reports remain intact. The raw pre-migration save is copied to the backup slot before the migrated save replaces it.

Each rival activity log retains at most 12 entries. The UI displays the latest four entries. This keeps the save bounded even when the player leaves the game for long periods.

## 5. Current UI

The DUNIA tab shows each rival's doctrine, ruler, Keep level, army size, wounded reserve, decision count, current resources, active queues, recent activities and approximate time until its next decision.

## 6. Explicit boundaries

This milestone is a persistent economy and military-preparation simulation. It does **not** yet include:

- Player-facing raids, scouting missions or dispatching an army to a rival.
- Rival-vs-player battles or rival-vs-rival battle resolution.
- Persistent enemy casualties, wounded recovery or Infirmary behavior.
- Diplomacy, alliances, treaties, reputation or declarations of war.
- Territory ownership, map movement, gathering, resource nodes or world-map rendering.
- Autonomous battle campaigns or LLM-powered natural-language behavior.

The fixed Battle-tab practice garrison remains a separate training target. Its casualties do not modify any rival kingdom.

## 7. Verification targets

The test suite must prove deterministic rival state for the same initial save and timestamp, independent rival identity/profiles, valid resource bounds, valid job queues, no changes to the player's city from rival progression, bounded activity history, and v1/v2/v3-to-v4 save migration. Runtime startup, long-session behavior and memory use still require a real Windows device test.
