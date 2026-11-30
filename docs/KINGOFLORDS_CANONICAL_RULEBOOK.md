# KingofLords — Canonical Game Rulebook

> **Purpose:** Define the original rules and engineering contracts that KingofLords must implement.  
> **Mode:** Offline-first single-player testing, with AI factions and no required game server.  
> **Status:** Design decisions and provisional rules; numerical balance remains to be tuned.  
> **Companion documents:** [Reference Knowledge Base](REFERENCE_KNOWLEDGE_BASE.md) · [System Interaction Map](SYSTEM_INTERACTION_MAP.md) · [Deep Systems Audit](LORDS_MOBILE_DEEP_SYSTEMS_AUDIT.md).

---

## 1. Authority and change control

This document is the implementation authority for KingofLords once a rule is marked **Approved**. The Lords Mobile documents are references, not the source of truth for our numerical balance.

### Rule states
- **Approved:** Implement exactly as written unless a later decision changes it.
- **Provisional:** Chosen direction; requires a prototype or balance test.
- **Deferred:** Not part of current milestone.
- **Open:** Must be resolved before the dependent feature is implemented.

Every change to a core rule must update:
1. this rulebook;
2. the relevant data definition;
3. the system interaction map if ownership/flow changes;
4. test cases and save migration if stored state changes.

Never fix a bug by changing a visible number without updating the canonical rule.

---

## 2. Product scope

### 2.1 Target experience

KingofLords is an original kingdom-strategy game with:
- city building and management;
- production and research;
- troop training and formation strategy;
- Hero collection and campaign;
- exploration and PvE;
- AI-controlled rival kingdoms;
- timed progression that continues while the application is closed;
- save persistence across game updates.

### 2.2 Testing mode

**Approved target:** Offline single-player. All systems needed to test the core loop must work without an internet connection after the game is installed.

The AI factions are local simulated entities, not disguised online players. No global leaderboard, real guild chat, player-to-player trading or real-time PvP is claimed in the test build.

### 2.3 Explicit non-goals for first playable build

- MMO server or persistent shared world;
- real player guilds, chat, direct messages or invites;
- real player reinforcement/rally;
- online PvP and global rankings;
- paid currency, subscriptions, loot boxes or pay-to-win;
- exact numerical reproduction of Lords Mobile;
- copied proprietary art, code, characters, maps, UI, music or text.

---

## 3. Technology direction

### 3.1 Engine and tool constraint

The user has rejected Godot because the available laptop cannot comfortably run its editor. Do not reintroduce Godot/Unity/Unreal as the default.

**Provisional candidate:** TypeScript + HTML5 Canvas 2D for rendering/game UI, packaged with Tauri 2 for Windows desktop. WebView2 is the rendering host on supported Windows installations. This is a candidate, not a final engine decision.

Before full implementation, build a minimal proof:
- opens on the target Windows laptop;
- uses low memory at idle;
- renders a scrollable city map with sprite animation;
- saves/loads a local JSON/SQLite-backed state;
- packages into a Windows installer;
- can be updated without replacing the save directory.

The technology is approved only after that proof runs on the actual target device or an equivalent 4 GB RAM test environment.

### 3.2 Rendering boundary

Rendering is presentation only:
- Canvas draws sprites, tiles, UI and effects;
- animation reads game state;
- clicking a UI control dispatches a command;
- the simulation decides the result;
- animation cannot grant resources or determine battle outcomes.

### 3.3 Runtime layers

1. **Presentation:** screens, buttons, HUD, camera, sprite rendering.
2. **Application commands:** validated player actions.
3. **Domain systems:** economy, city, jobs, troop registry, Hero, battle, world, quests and events.
4. **Simulation clock:** timestamp settlement, deterministic event ordering.
5. **Persistence:** versioned save, backup, migration.
6. **Updater/launcher:** downloads/build replacement only; never owns gameplay data.

---

## 4. Stable identifiers and numeric types

### 4.1 IDs

Every persistent entity uses a stable ID:
- playerId;
- buildingInstanceId;
- jobId;
- troopStackId;
- marchId;
- heroId;
- companionId;
- itemInstanceId;
- mapObjectId;
- battleId;
- questId;
- eventId;
- rewardClaimId.

Display names, translated text and array indexes are never persistent keys.

### 4.2 Numeric policy

- Resource balances: integer smallest units.
- Troop counts: non-negative integers.
- Levels/ranks: bounded integers.
- Time: integer Unix milliseconds or seconds, using one chosen unit consistently.
- Percentages: decimal fixed-point or integer basis points; do not store as display strings.
- Battle simulation: deterministic seeded random source.
- Derived stats: computed from definitions and modifier sources; cached values must be rebuildable.

Do not mix integer seconds, floating minutes and string countdowns as the underlying timer data.

### 4.3 Validation rules

Reject:
- negative quantities;
- NaN/Infinity;
- malformed timestamps;
- invalid enum states;
- duplicate entity IDs;
- unresolved references;
- values above declared caps;
- unknown ruleset versions without a migration policy.

---

## 5. Canonical player and save model

### 5.1 Player profile

Stores:
- stable playerId;
- displayName;
- creation timestamp;
- account level/EXP;
- Power breakdown;
- chapter progress;
- unlock flags (derived where possible);
- settings;
- last simulation timestamp.

### 5.2 Save sections

Keep logical sections separate:
- profile;
- city/buildings;
- resource ledger;
- active jobs and queues;
- research and talents;
- troop stacks;
- marches and reservations;
- Hero roster and campaign;
- Companion roster;
- inventory/equipment/relics;
- world map and AI factions;
- quests/achievements/events;
- reports;
- settings and schema metadata.

### 5.3 Save invariants

- schema version is explicit;
- writes are atomic;
- previous valid save is backed up;
- entity IDs are unique;
- all references resolve;
- no unit belongs to two exclusive states;
- resource values obey capacity rules;
- active jobs reference existing targets;
- reward claims have unique IDs;
- save corruption never overwrites the last known-good save.

---

## 6. Economy rules

### 6.1 Core resources

Approved first-test resource families:
- Food;
- Timber;
- Stone;
- Iron;
- Gold.

No additional resource is introduced until it has at least one unique source, one unique sink and a meaningful player decision.

### 6.2 Resource ledger

One service owns all balance changes. A resource record includes:
- resourceId;
- currentAmount;
- capacity;
- productionPerHour;
- consumptionPerHour;
- lastSettledAt;
- protectedAmount if protection is implemented;
- rulesetVersion.

Buildings and UI do not mutate balances directly.

### 6.3 Transaction commands

All resource changes use explicit commands:
- AddResources;
- SpendResources;
- OpenResourcePack;
- ConvertResources;
- SetCapacity;
- SetProductionRate;
- SetConsumptionRate.

A transaction records source, sink, amount, time, entity and idempotency key.

### 6.4 Capacity/overflow

Default policy:
- live resources cannot exceed capacity;
- production stops at capacity;
- item pack use previews overflow;
- rewards that exceed storage follow a mode-specific explicit rule (reject, partial claim or overflow conversion);
- no hidden overflow storage.

### 6.5 Food upkeep

Provisional first-build rule:
- upkeep is calculated from active owned troops, not troops currently in training;
- upkeep is settled over elapsed time;
- negative food does not kill troops;
- if food is negative, show warning and disable only actions explicitly declared to require available food;
- no offline troop desertion.

This policy can be adjusted by design, but no silent casualty is allowed.

---

## 7. Timed jobs and queue rules

### 7.1 Unified job structure

Every timed activity uses:
- jobId;
- jobType;
- targetId;
- startTimestamp;
- completionTimestamp;
- status;
- costSnapshot;
- durationSnapshot;
- modifierSnapshot;
- rulesetVersion;
- settlementId.

### 7.2 Job states

Available → Queued (optional) → Running → Ready → Completed.

Terminal alternatives:
- Cancelled;
- Failed (only for a defined reason);
- Invalidated (only through migration/content policy).

Do not mark a job Completed merely because its countdown reached zero. It must run its completion transaction.

### 7.3 Job categories

- construction/upgrade;
- research;
- troop training;
- healing;
- gathering;
- march/travel;
- companion training;
- Chronicle/Saga-style Hero assignments;
- special mission/event timers.

Each category has its own queue/capacity rules. Do not use one global "timer" with no job type.

### 7.4 Snapshot policy

Default:
- cost is paid at start;
- duration modifiers are snapshotted at start;
- completed output/effect applies at settlement;
- later equipment/research/boost changes do not retroactively alter a running job;
- a content update does not rewrite an active job's paid cost.

If a job type needs dynamic modifiers, that exception must be documented and tested separately.

### 7.5 Idempotent start and finish

Rapid double-clicks must not create duplicate jobs. Completion must use a one-time settlement ID. If the process crashes during completion, load must either finish the transaction or roll it back atomically.

### 7.6 Duration calculation

Provisional formula:
FinalDuration = max(MinimumDuration, ceil(BaseDuration / (1 + ApplicablePercentageBonuses)) - FlatReductions - AppliedSpeedUps).

All bonuses declare stacking type and category. The UI displays the same computed value the scheduler stores.

---

## 8. Offline simulation clock

### 8.1 No continuous background loop required

Construction, research, training, travel, production and regeneration are computed from timestamps. The system does not need to run while the user closes the application.

### 8.2 Startup settlement pipeline

1. Load last valid save.
2. Validate schema and references.
3. Make a pre-migration backup.
4. Run schema migration.
5. Read last simulation timestamp.
6. Detect clock rollback or extreme time jump.
7. Build a timeline of due jobs, arrivals, expiries and state changes.
8. Settle changes chronologically.
9. Split production/upkeep intervals at state-changing events.
10. Update AI/event/quest state.
11. Generate reports/notifications.
12. Save atomically.
13. Render the settled world.

### 8.3 Time ordering

All events with equal timestamps use one declared deterministic priority. The scheduler must not depend on whichever UI component checks its timer first.

### 8.4 Clock manipulation

Offline testing accepts that the user can change the local clock. Defenses:
- detect backward time;
- cap/handle extreme catch-up according to a documented rule;
- never settle one job/reward twice;
- preserve timestamp audit logs.

This does not make the local clock suitable for competitive online play.

---

## 9. City and building rules

### 9.1 Building definition vs instance

Building definition owns:
- max level;
- costs/durations;
- prerequisites;
- output/capacity;
- effects/unlocks;
- animation stage keys.

Building instance owns:
- instance ID;
- definition ID;
- level;
- coordinate;
- current state;
- active job;
- stored output;
- last settlement time;
- HP/integrity if relevant.

### 9.2 City placement

Initial test build may use fixed building positions. If free placement is introduced:
- grid occupancy must be validated;
- no overlap;
- placement must persist;
- hitbox and visual location must agree.

### 9.3 Castle/Keep

Keep controls:
- chapter/feature gates;
- building max level;
- army/march capacity if designed;
- city overview;
- visible next progression milestone.

The Keep overview should expose the economic dashboard, not only upgrade cost.

### 9.4 Buildings to prove first

- Keep;
- Farmstead;
- Timber Yard;
- Stone Quarry;
- Iron Mine;
- Barracks;
- Academy;
- Infirmary;
- Watchtower/Wall.

Additional buildings are unlocked after the vertical slice works.

---

## 10. Research and modifier rules

### 10.1 Research node

Every research node has:
- stable ID;
- branch;
- level cap;
- prerequisites;
- building requirement;
- cost/duration by level;
- unlock effects;
- stat modifiers;
- ruleset version.

### 10.2 Effect ownership

A research node owns its effect definition. It does not directly edit troop base stats or resource rates. The Stat/Effect service resolves applicable effects for a requested context.

### 10.3 Modifier types

- flat additive;
- percentage additive;
- multiplicative;
- highest-only by group;
- exclusive choice;
- conditional override;
- snapshot-only.

Every effect declares:
- source;
- stat;
- target;
- context;
- condition;
- stacking group;
- start/expiry;
- snapshot policy;
- display label.

### 10.4 Debugging

Provide an internal stat inspector that displays base value, every applied/skipped modifier, condition reason, stacking order and final result.

---

## 11. Troop and army rules

### 11.1 Troop families

First design families:
- Infantry;
- Ranged;
- Cavalry;
- Siege.

The first three use a readable counter triangle. Siege is focused on fortifications/static defence. Do not make counter matchups auto-win.

### 11.2 Troop stack

Store troop groups, not one runtime object per soldier:
- stackId;
- troopType;
- tier;
- quantity;
- owner/source;
- current location/state.

Rendering can show a limited number of representative soldiers while combat math uses group quantities.

### 11.3 Unit state exclusivity

A troop quantity must belong to exactly one state:
Ready, Reserved, Marching, Gathering, Attacking, Defending, Wounded, Healing, Protected, Dead.

Partial stack allocation creates new reservation records; do not duplicate the original total.

### 11.4 March and capacity

Keep separate:
- simultaneous march slots;
- units per march;
- total troop inventory;
- cargo/carry capacity;
- garrison capacity;
- hospital capacity;
- rally capacity.

### 11.5 Formation

One shared data definition controls:
- slot positions;
- front/middle/back;
- eligible troop families;
- target exposure;
- fallback when empty;
- research unlock;
- rendering coordinates.

First build may use three original formations: Balanced Line, Defensive Phalanx and Breakthrough Wedge. More are added after drill tests.

---

## 12. Battle engine and casualty policy

### 12.1 Deterministic engine

Input snapshot:
- battle seed;
- ruleset version;
- both sides' troop stacks;
- formation;
- commander/Heroes;
- equipment/research/talent modifiers;
- terrain;
- mode context.

Output:
- timeline/event stream;
- survivors/wounded/dead;
- damage/healing;
- objective result;
- rewards;
- battle report snapshot.

Same input and same seed must produce the same result.

### 12.2 Renderer separation

Simulation continues independently of animation. Pause, fast-forward, skipped animation or 30 FPS cannot change the outcome.

### 12.3 Mode-specific policies

Every mode declares:
- permanent loss;
- wounded rate/allocation;
- Infirmary priority;
- Sanctuary/protection;
- healing multiplier;
- wall/trap repair;
- re-entry;
- reward policy;
- scoring;
- timeout.

Initial testing defaults:
- tutorial/campaign: no permanent troop loss;
- drill/arena simulation: no real troop loss;
- monster hunt/stronghold: explicit low-risk PvE policy;
- AI field attack: risk visible before dispatch;
- home defence: Infirmary priority and clear overflow rule;
- event mode: separate ruleset.

### 12.4 Battle reports

Report is created only after settlement. It references the original input snapshot and result ID. Deleting or reading a report cannot change battle outcome or reward balances.

The first executable aggregate combat rules, original formation values, deterministic damage calculation and casualty settlement policy are documented in [Battle Rules 0.1](BATTLE_RULES.md). The current implementation covers Safe Drill and Field Skirmish only; the remaining battle contexts stay deferred until their owning systems exist.

---

## 13. Hero and campaign rules

### 13.1 Hero data

Each Hero has:
- stable ID;
- original name/lore;
- role/class;
- base attributes/growth;
- level/EXP;
- rank/grade;
- medals/trophies;
- skills and cooldowns;
- equipment/Armament references;
- deployment/assignment state.

### 13.2 Hero stages

Hero Stage is a separate RPG simulator:
- unique Heroes;
- explicit stamina pool;
- chapter/stage data;
- waves and objective;
- crown rules;
- rewards and first-clear state;
- sweep eligibility.

Do not let Hero Stage stamina be reused as Monster Hunt energy.

### 13.3 Separate Hero modes

Hero Stage, Hero Arena, Battle Spirit, Heroic Chronicle and Army Commander contexts use different rules. A Hero can have different contextual stats. Never combine all into one generic "Hero Power."

### 13.4 Heroic Chronicle / Saga-style system

Deferred until core Hero progression is stable. If implemented:
- timed assignment;
- Hero availability reservation;
- grade/reward table;
- Saga/Chronicle EXP;
- one-time reward result;
- exact stat snapshot;
- no random reroll layer initially.

---

## 14. Companion, equipment and collection rules

### 14.1 Companions

First test may include three original companions:
- economy;
- exploration;
- battle.

Each effect declares context and trigger. A triggered effect must fire once per declared condition.

### 14.2 Equipment

First gear loadouts:
- Builder;
- Scholar;
- Quartermaster;
- Monster Hunter;
- Infantry Commander;
- Ranged Commander;
- Cavalry Commander;
- Siege Engineer.

An item effect must declare context and conditional requirements. Presets validate ownership/slot compatibility before equip.

### 14.3 Jewel / Sigil

Deferred until equipment is stable. If implemented, these remain separate slot/item types with different rules and removal costs.

### 14.4 Artifact / Relic

Use one simple progression track first. Duplicate conversion and set bonuses require explicit formulas and one-time settlement.

### 14.5 Armaments / reroll-like systems

Deferred. Do not ship random reroll/preview systems in v0.1. If later added:
- candidate preview does not mutate current state;
- apply is atomic;
- cancel consumes nothing;
- old effect set is preserved until acceptance;
- effect context is visible;
- recast only targets a valid effect;
- no duplicate material consumption.

---

## 15. World map, gathering and monster rules

### 15.1 Map data

World objects have stable IDs, coordinates, biome, level, owner/faction, stock/HP, respawn and ruleset.

### 15.2 Movement

Travel time is calculated from distance, route, terrain, unit speed, carrying load and approved modifiers. It is snapshotted when dispatched.

### 15.3 Gathering

Required:
- valid march slot;
- available units;
- valid target stock;
- carry capacity;
- route;
- time;
- storage/overflow preview;
- deterministic reward settlement.

### 15.4 Monster hunt

Dedicated resource pool, target weakness/resistance, Hero lineup, energy cost and reward table. Target invalidation/refund behavior must be explicit.

---

## 16. Quests, events and AI

### 16.1 Domain-event driven progress

Quest/event progress consumes committed domain events. It must not be granted from UI render code.

### 16.2 Reward claim

Every reward has a unique claim ID. A crash after payout must not grant it again.

### 16.3 Event schedule

Event definitions are data:
- recurrence;
- start/end;
- eligibility;
- objectives;
- scoring;
- reward table version;
- ruleset version.

### 16.4 AI faction fairness

AI uses the same core rules where practical. Any difficulty bonus is explicit. AI cannot use one troop stack in two places or finish jobs before time without a declared modifier.

### 16.5 Persistent offline rival kingdoms

The first single-player world slice stores four persistent rivals: Veyra (balanced), Kharvoss (military), Elyndra (research), and Frostmere (defensive). Each rival owns independent resource balances, capacities, production remainders, seven building instances, research levels, troop and wounded counts, construction/research/training queues, a seeded random state, a decision sequence, and a bounded activity log.

Rival decisions use the project's own costs, production rates, queue durations, research unlocks, troop training limits, and resource caps. A rival may plan without committing an action. Profiles change action priorities and target army composition; a deterministic per-rival random stream varies the decision delay. The implementation must not grant hidden free resources, instant completions, or duplicate troop stacks.

Rivals advance inside the same offline timestamp simulation and seven-day catch-up cap as the player. Their decisions are local and rule-based, not networked users or remote language-model agents. Their activity logs are bounded to prevent unbounded save growth.

The first slice is economic and military preparation only. It does not yet implement player-facing raids, rival-vs-player battle dispatch, diplomacy, alliances, territory ownership, map movement, persistent rival casualties, or an autonomous war campaign. These systems must be added with explicit combat, march, casualty, and world-state transactions rather than simulated by decorative activity text.

---

## 17. Save, migration and updater

### 17.1 Save migration

For each schema migration:
- source/destination version;
- required field changes;
- data transformation;
- default values;
- active job compatibility;
- ID preservation;
- backup;
- rollback;
- fixtures/tests.

### 17.2 Updater boundary

The launcher/updater:
- checks manifest/release;
- downloads to staging;
- verifies hash/signature;
- closes game;
- replaces binaries atomically or recoverably;
- keeps rollback build;
- never deletes/modifies save directory.

The game can launch the last working version when no internet or update service is available.

---

## 18. Low-spec performance rules

Target: Windows device with 4 GB RAM.

Initial budgets are provisional and must be measured:
- 30 FPS target;
- limited active animated sprites;
- sprite atlases;
- culling off-screen entities;
- pooled particles/effects;
- no per-soldier runtime entity for large armies;
- limited sound concurrency;
- lazy load of map/hero/monster art;
- low-effects mode;
- startup/load time measured;
- battle sim time measured separately from rendering.

Do not describe performance as optimized until measured on the target machine.

---

## 19. Definition of done for a subsystem

A subsystem is not complete because it has a menu or animation.

It must:
1. implement its commands and state transitions;
2. validate all preconditions;
3. reject invalid inputs;
4. save/load correctly;
5. settle offline time correctly;
6. emit the correct domain events;
7. have regression tests for edge cases;
8. preserve state across game update;
9. work without internet if offline mode requires it;
10. remain inside the target performance budget;
11. have UI that accurately reflects authoritative state;
12. have docs updated.

---

## 20. Open decisions before full implementation

These must be resolved through a small playable prototype and balanced design:
- exact renderer/desktop shell after 4 GB performance proof;
- isometric versus top-down camera;
- fixed city slots versus grid placement;
- number of construction/research/training queues;
- food-negative consequences;
- exact resource cost/duration curve;
- number of early troop tiers;
- casualty policy per PvE/AI mode;
- campaign stamina/energy regeneration values;
- initial Hero roster and campaign stage count;
- AI faction simulation granularity;
- save format (SQLite vs versioned structured files);
- updater packaging and signing route;
- whether first test build uses a single city scene or a separate world map scene.

Do not bury these unresolved choices in arbitrary code defaults.
