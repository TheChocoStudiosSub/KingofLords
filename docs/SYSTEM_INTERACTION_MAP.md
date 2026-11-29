# KingofLords — System Interaction Map

> **Purpose:** Explain how the game's systems affect each other, which events connect them, and which transactions must stay atomic.  
> **Status:** Architecture/design reference for the offline testing build.  
> **Primary sources:** [Reference Knowledge Base](REFERENCE_KNOWLEDGE_BASE.md) · [Deep Systems Audit](LORDS_MOBILE_DEEP_SYSTEMS_AUDIT.md) · [Canonical Rulebook](KINGOFLORDS_CANONICAL_RULEBOOK.md).

---

## 1. Core system graph

~~~~mermaid
flowchart TD
    PROFILE["Player Profile / Progression"]
    CITY["City / Buildings"]
    ECON["Resource Ledger / Production"]
    JOBS["Timed Job Scheduler"]
    RESEARCH["Research / Talents"]
    HERO["Heroes / Campaign"]
    COMP["Companions"]
    GEAR["Equipment / Relics / Armaments"]
    TROOPS["Troops / Training"]
    ARMY["Army / Formations / Marches"]
    MAP["World Map / Nodes / Factions"]
    BATTLE["Deterministic Battle Engine"]
    CASUALTY["Casualty / Recovery"]
    QUEST["Quests / Achievements"]
    EVENTS["Events / Campaign Rulesets"]
    COUNCIL["AI Council / Rival Factions"]
    REPORTS["Mail / Reports / Notifications"]
    SAVE["Save / Migration / Backup"]

    PROFILE --> CITY
    CITY <--> ECON
    CITY --> JOBS
    RESEARCH --> CITY
    RESEARCH --> TROOPS
    RESEARCH --> ARMY
    RESEARCH --> HERO
    HERO --> GEAR
    COMP --> ARMY
    GEAR --> HERO
    GEAR --> ARMY
    ECON --> JOBS
    JOBS --> CITY
    JOBS --> TROOPS
    JOBS --> RESEARCH
    CITY --> ARMY
    TROOPS --> ARMY
    ARMY --> MAP
    MAP --> BATTLE
    ARMY --> BATTLE
    HERO --> BATTLE
    COMP --> BATTLE
    GEAR --> BATTLE
    RESEARCH --> BATTLE
    BATTLE --> CASUALTY
    CASUALTY --> TROOPS
    BATTLE --> ECON
    BATTLE --> QUEST
    BATTLE --> EVENTS
    JOBS --> QUEST
    ECON --> QUEST
    QUEST --> EVENTS
    EVENTS --> COUNCIL
    COUNCIL --> ARMY
    COUNCIL --> MAP
    REPORTS <-- JOBS
    REPORTS <-- BATTLE
    REPORTS <-- QUEST
    REPORTS <-- EVENTS
    SAVE <--> PROFILE
    SAVE <--> CITY
    SAVE <--> ECON
    SAVE <--> JOBS
    SAVE <--> TROOPS
    SAVE <--> HERO
    SAVE <--> ARMY
    SAVE <--> MAP
    SAVE <--> EVENTS
~~~~

A system may read data from several other systems, but it should not write arbitrary fields owned by those systems. For example, the Battle Engine produces a result; the Casualty Settlement service changes troop ownership states; the Resource Ledger changes balances; and the Quest/Event systems consume emitted result events.

---

## 2. System ownership boundaries

| System | Owns | May read | Must not directly mutate |
|---|---|---|---|
| Profile | Player identity, level, EXP, progression flags | Quest, city, power sources | Troop counts, resources, active jobs |
| City/Buildings | Building instances, levels, placement, HP/state | Resource, research, jobs | Resource balances, troop ownership |
| Resource Ledger | Resource balances, capacities, production rates, upkeep | Buildings, research, buffs, troops | Building levels, battle outcomes |
| Job Scheduler | Construction/research/training/healing/travel jobs | Costs, bonuses, targets | UI state, art animation |
| Research | Node completion, effect definitions, unlocks | Academy, player level, prerequisites | Direct resource or troop balance changes |
| Troop Registry | Troop stacks and ownership state | Training, battle, map | Resource balances, building levels |
| Army/March | Selected troop stacks and mission reservations | Troop Registry, formation, map | Permanent casualty count |
| Hero System | Hero roster, levels, ranks, skills | Campaign, gear, research | Troop inventory |
| Companion System | Companion roster, growth and abilities | Familiar buildings, materials | Hero or troop counts |
| Equipment/Relic | Items, slots, effects, set state | Inventory, Hero, Leader, contexts | Resource ledger except through cost transaction |
| World Map | Map object IDs, node stock, regions, factions | Army, event rules | Troop ownership directly |
| Battle Engine | Deterministic result/event stream | Attacker/defender snapshots, mode rules | Persistent inventories and currencies |
| Casualty Settlement | Ready/wounded/dead/protected troop transitions | Battle result, Infirmary/Sanctuary | Battle math |
| Quest Engine | Objective progress and claim state | Domain events | Source-system state |
| Event Engine | Event phase, score ledger, reward state | Domain events, schedule | Source-system state |
| AI Council/Factions | AI plans, reservations and decision state | Economy, map, troops, event | Player-owned state without an explicit action |
| Reports | Read status, archive and report payloads | Result/job/event data | The outcome that generated the report |
| Save/Migration | Persistence and schema version | All state snapshots | Game rules, other systems' runtime behavior |

**Rule:** A subsystem should not reach into another subsystem's private data and adjust a value to "make the UI work." Use a command or domain event with a defined owner.

---

## 3. Primary progression chains

### 3.1 City → economy → next city upgrade

1. Building level controls production/output/capacity.
2. Resource settlement adds only the amount allowed by free storage.
3. Resource balances are spent by construction/research/training/crafting.
4. The next building upgrade has prerequisites, cost, duration and unlock effects.
5. Completion changes the building instance and recalculates dependent rates.
6. The changed rates affect future production, not already-settled past time.

**Failure risks:** free resources through duplicate completion, storage overflow, using pre-upgrade production for the whole offline period, or granting a new unlock twice.

### 3.2 City → Academy → research → every dependent system

Research may affect:
- building unlocks or level caps;
- construction/research speed;
- resource output/storage;
- troop tier or training;
- formation availability;
- army size, capacity, travel or combat;
- monster hunt;
- companion abilities;
- siege/fortress/event modes.

The research system owns the completed node and effect definitions. Consumers query the effect service. They do not copy research numbers into separate local fields.

### 3.3 Economy → training → army → battle → recovery

1. Player chooses unit type, tier, quantity and Barracks queue.
2. Resource Ledger validates and spends costs.
3. Job Scheduler creates a training order.
4. Completion adds troop stacks to Troop Registry once.
5. Army Builder reserves available stacks for a march.
6. Battle Engine receives a snapshot.
7. Casualty Settlement distributes results to ready/wounded/dead/protected.
8. Infirmary/Healing jobs restore wounded stacks.
9. Army availability and Power are recalculated.

**Failure risks:** units counted twice, training completion after a patch changes costs, a unit reserved in two marches, wounded units being deployed, or healing creating extra units.

### 3.4 Heroes → Hero Stages → roster progression

1. Stage unlock is checked from chapter/feature requirements.
2. Hero Stamina pool is settled.
3. Team selection validates unique, unlocked Heroes.
4. Hero Battle Engine resolves waves/targets/skills.
5. Crown/objective result is settled.
6. XP, medals/trophies and one-time rewards are granted.
7. Hero level/rank/skills are recalculated.
8. New Heroes/stages/Elite/Challenge/Chronicle unlocks can become available.

Sweep is a separate fast-resolution command. It must validate eligibility and still use the correct stamina/reward table.

### 3.5 Monster Hunt → materials → gear → combat

1. Monster Manual exposes type, weakness and threat.
2. Hunt party and dedicated energy are validated.
3. Energy is spent once.
4. Hunt battle uses monster-specific resistances/bonus contexts.
5. Loot table is resolved and persisted.
6. Monster material enters inventory.
7. Workshop recipes can consume material.
8. Gear affects a declared activity context.
9. Better gear enables more difficult hunt or army tasks.

**Failure risks:** wrong resistance, wrong equipment context, multi-hit receiving a single-hit streak bonus, duplicate material drop or energy consumed for an invalid target.

### 3.6 Familiar / Companion → economy and army

Companion effects may target different consumers:
- production;
- construction/research/training;
- support resource/energy;
- battle army stat;
- conditional battle trigger;
- Familiar training/pact merge.

Each effect includes an explicit context and activation condition. The companion system does not inject a single aggregate "familiar power" bonus into all systems.

### 3.7 Leader gear / relics / Hero Armaments → stat context

A modifier may affect:
- construction;
- research;
- production;
- hunting;
- troop-family ATK/HP/DEF;
- general Army ATK/HP/DEF;
- Darknest-specific battle;
- Wonder/fortress;
- Leader-present battle;
- Hero Colosseum;
- Saga reward chances.

A stat query always includes a context. A generic getAttackBonus() is insufficient.

---

## 4. System interaction matrix

| Source | Consumer | Data passed | When applied | Required invariant |
|---|---|---|---|---|
| Building upgrade | Resource Ledger | New rate/capacity | On completion settlement | No retroactive production |
| Resource Ledger | Construction | Cost validation/charge | Start transaction | Spend exactly once |
| Research | Construction | Speed/unlock | Job start snapshot | Correct category only |
| Talent | Research/Construction | Contextual percentage | Job start snapshot | Stacking group respected |
| Equipment | Construction/Research | Contextual speed | Job start snapshot | Loadout changes do not mutate active job |
| Training | Troop Registry | Finished troop stack | Job completion | Add quantity exactly once |
| Troop Registry | Army Builder | Available stack counts | Dispatch | No double reservation |
| Formation | Battle Engine | Slot/frontline rules | Battle snapshot | UI and simulator share definition |
| Hero | Battle Engine | Skills/leader context | Battle snapshot | No wrong mode leakage |
| Familiar | Battle Engine | Passive/trigger effects | Battle snapshot | Trigger once, context enforced |
| Battle Engine | Casualty Settlement | Structured battle result | Result commit | Deterministic, idempotent |
| Casualty Settlement | Infirmary | Wounded stacks | After result | Capacity enforced |
| Healing Job | Troop Registry | Restored stacks | Completion | No duplicate units |
| World Map | March Scheduler | Node/target/path/time | Dispatch | Target still valid |
| March Scheduler | Resource Ledger | Cargo settlement | Return | Storage cap/overflow explicit |
| Monster Hunt | Inventory | Loot/material | Kill/result commit | Unique result ID |
| Job completion | Quest Engine | Domain event | After commit | Duplicate event ignored |
| Battle result | Event Engine | Score event | After settlement | Event window and ruleset version |
| AI Council | Army/March | Reserved contribution | Accept/dispatch | Contribution locked once |
| Save migration | All systems | New schema/state | Startup | Preserve IDs and active jobs |
| Updater | Save directory | No mutation | Install/update | Save isolated from binaries |

---

## 5. Domain event catalogue

Use named events instead of direct cross-system writes.

### Profile/progression
- PlayerCreated
- PlayerLeveledUp
- ChapterCompleted
- FeatureUnlocked
- AchievementCompleted

### City/economy
- BuildingConstructed
- BuildingUpgradeStarted
- BuildingUpgradeCompleted
- BuildingDamaged
- ResourceProduced
- ResourceConsumed
- ResourceStorageFilled
- ResourcePackOpened
- TradeCompleted

### Research
- ResearchStarted
- ResearchCompleted
- ResearchEffectActivated

### Troops/army
- TrainingStarted
- TrainingCompleted
- ArmyReserved
- ArmyDispatched
- ArmyArrived
- GatheringStarted
- GatheringCompleted
- ArmyReturned
- ArmyReleased

### Heroes/companions/gear
- HeroRecruited
- HeroLeveledUp
- HeroPromoted
- HeroSkillUpgraded
- CompanionGrew
- CompanionSkillUnlocked
- EquipmentCrafted
- EquipmentEquipped
- RelicUpgraded
- ArmamentChanged

### Battle/recovery
- BattlePrepared
- BattleResolved
- BattleSettled
- TroopsWounded
- TroopsLost
- TroopsRecovered
- HealingCompleted
- LootGranted

### Quests/events/council
- QuestAccepted
- QuestProgressed
- QuestCompleted
- QuestRewardClaimed
- EventStarted
- EventPhaseChanged
- EventScoreAdded
- EventSettled
- CouncilHelpAccepted
- CouncilHelpCompleted
- RallyContributionLocked

Every event needs:
- event ID;
- source system;
- source transaction ID;
- event timestamp;
- ruleset/content version;
- payload version;
- idempotency key.

---

## 6. Transaction boundaries

These actions must be atomic from the player's perspective:

### Construction / research / training start
- validate target and prerequisites;
- validate queue;
- calculate final cost/time;
- deduct resources;
- create job;
- attach job to target;
- emit event.

Either all happen or none happen.

### Job completion
- lock job;
- validate target and active state;
- apply output/level/unit/research;
- update derived effects;
- update progress/quest;
- persist result/claim ID;
- mark job complete;
- emit one completion event.

### Battle settlement
- persist battle snapshot/result;
- calculate casualty distribution;
- update troop location/ownership;
- grant loot and resource reward;
- apply quest/event score;
- write report;
- mark battle settlement ID consumed.

Never grant loot in the animation callback.

### Item/chest consumption
- validate item and target;
- calculate output;
- apply item/resource balance;
- record transaction;
- mark claim consumed;
- refresh UI.

### Trade
- reserve or atomically spend inputs;
- create outputs;
- check storage/overflow;
- record transaction;
- never allow rounding to produce value from nothing.

---

## 7. Exclusive ownership and reservation model

A troop stack can be split into quantities, but each quantity must belong to exactly one ownership state:
- ready;
- reserved for march;
- travelling;
- gathering;
- attacking;
- defending/garrisoned;
- wounded;
- healing;
- protected/sheltered;
- dead.

Use stack allocation/reservation IDs. Do not store one mutable troop count in several screens.

Heroes can likewise be in exclusive assignments when relevant:
- available;
- deployed to Hero Stage;
- assigned to Saga/Chronicle mission;
- assigned to Familiar Gym;
- assigned as army commander;
- recovering/locked by an activity.

A game rule may allow a Hero to fight in one context while appearing in another snapshot, but that is an explicit mode rule, not an accidental duplicate.

---

## 8. Time and offline settlement interactions

### 8.1 Different time domains

| Time domain | Example | Stored as |
|---|---|---|
| Timed job | construction/research/training/healing | start/end timestamp |
| Travel | march/gather/return | depart/arrival/return timestamp |
| Regeneration | Hero Stamina/Hunt Energy | pool cap/rate/last settlement |
| Temporary effect | boost, shelter, buff | activated/expiry timestamp |
| Event schedule | event phase | start/end and phase |
| Visual world clock | day/night | presentation clock, not economy authority |
| Cooldown | support skill/AI action | ready timestamp |

### 8.2 Settlement timeline

The simulation should not apply the current troop count or current production rate across the entire offline interval if something changed midway.

Split the interval at meaningful events:
- training completion changes upkeep;
- building upgrade changes production/capacity;
- research completion changes a modifier;
- march return adds/changes troops;
- battle settlement changes troop counts;
- boost expiry changes speed/production;
- event start/end changes reward eligibility.

### 8.3 Deterministic ordering

If several events share the same timestamp, define an ordering priority and test it. Example:
1. expire temporary modifiers;
2. finish jobs;
3. settle travel arrivals;
4. settle battles/results;
5. apply production/consumption segments;
6. update quest/event windows;
7. generate reports;
8. save.

The exact order may be adjusted, but it must be one documented rule.

---

## 9. Mode rulesets and context propagation

A battle mode provides a complete ruleset:
- stat context;
- casualty policy;
- wounded destination priority;
- permanent loss;
- healing multiplier;
- trap/wall repair;
- reward policy;
- re-entry;
- time limit;
- scoring;
- event eligibility.

Examples:
- Hero Stage: Hero stamina and Hero roster rules; no city troop casualties.
- Hero Arena: Hero lineup and rank; no city troop losses.
- Army Colosseum: army copy; no persistent troop losses.
- Monster Hunt: hunt energy, monster resistance and hunt loot.
- Field attack: army snapshot and field casualty policy.
- Home defence: wall/garrison/infirmary rules.
- Darknest-style PvE: rally/minimum party and special casualty rule.
- Guild Expedition/Frontier: event-specific healing, territory points and exit restore.
- Vergeway/Frontier Defense: cards/Aether, stage-local economy and lane objectives.
- War College/Drill: no-cost test simulation.

A mode ruleset must be versioned and snapshotted for any activity that can remain active while content changes.

---

## 10. AI Council and rival faction interactions

AI should not be a magical resource generator. It needs:
- state;
- goals;
- available units;
- resource constraints or an explicitly defined difficulty budget;
- cooldowns;
- travel/job reservations;
- target priorities;
- recovery;
- event objectives.

Council helpers are reserved like troops. A helper cannot reduce two unrelated timers or join two rallies at once unless a deliberate non-exclusive support rule allows it.

AI and player should use the same core mechanics when practical. Difficulty modifiers must be explicit data.

---

## 11. Reports and UI feedback are downstream projections

The report/inbox layer reads committed results:
- construction complete;
- research complete;
- training complete;
- gathering return;
- battle/monster hunt;
- quest/event reward;
- council assistance;
- save/update/migration.

Reading or deleting a report never reverses the system result. Reward claim is a separate transaction. UI animations never own game state.

---

## 12. Cross-system test scenarios

1. A resource building fills to cap while a construction timer completes.
2. Research completes at the same timestamp as troop training, and training uses the correct snapshot.
3. A player starts a march using a preset, then changes the preset while the army travels.
4. An army returns after a map node has been depleted by the AI.
5. A battle resolves while an event ends at the same timestamp.
6. A Hero is assigned to a Chronicle mission while the player tries to use the Hero in a stage.
7. A Companion support ability completes a job while the job scheduler also detects its finish.
8. A temporary gear bonus expires during a long battle.
9. The player upgrades an Infirmary while wounded units already exist.
10. The game updates while a Saga/Chronicle mission is active.
11. A quest is completed by a battle result and the app closes before the reward UI appears.
12. An event is disabled by a patch while a player has accepted a task from it.
13. A save migration renames an item but a Quick Swap preset still refers to the old ID.
14. AI contribution is accepted into a rally, then the target disappears before dispatch.
15. The user changes the system clock forward, receives offline progress, then changes it backward.
16. A full resource pack is opened when the storage has space for only part of its contents.
17. A Hero Armament preview is opened, the player cancels, and no materials/effects change.
18. A troop stack is split between garrison and march; only the dispatched quantity takes casualties.
19. A special event restores wall/traps on exit without duplicating the same restored units.
20. A battle replay is opened after a content update and still reproduces the historical result snapshot.

---

## 13. Design consequence

The key architecture requirement is that **systems communicate through explicit commands, snapshots, domain events and transactions**. Do not build a single large game script that owns resources, buildings, heroes, troops, battle and UI at once.

This map is a design contract. Update it whenever a new subsystem changes the ownership or flow of data.
