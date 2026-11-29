# KingofLords — Reference Knowledge Base

> **Purpose:** Consolidated working knowledge from the Lords Mobile research program.  
> **Status:** Reference synthesis, not source code or a claim of exact parity.  
> **Last reviewed:** 30 November 2026.  
> **Primary deep source:** [Lords Mobile Deep Systems Audit](LORDS_MOBILE_DEEP_SYSTEMS_AUDIT.md).

---

## 1. How to use this knowledge base

This file is the project's main study guide. It condenses the information collected across the first audit and five later research passes into a navigable reference.

For detailed edge cases, source notes and the full QA matrix, open the [Deep Systems Audit](LORDS_MOBILE_DEEP_SYSTEMS_AUDIT.md). For KingofLords' actual implementation decisions, use the [Canonical Rulebook](KINGOFLORDS_CANONICAL_RULEBOOK.md). For cross-system flows, use the [System Interaction Map](SYSTEM_INTERACTION_MAP.md).

### Evidence labels

| Label | Meaning | How to use it |
|---|---|---|
| Official description | Official IGG support, guide, store description or release note | Strong evidence for the stated feature/rule, but not necessarily for undocumented calculations |
| Official historical guide | Official IGG material that may be several years old | Strong evidence for historical design; verify current values and availability |
| Community reference | Wiki, calculator, guide or community catalogue | Useful mechanical detail; may be stale or incomplete |
| Cross-source corroborated | Multiple source types describe the same mechanic | Higher confidence in the broad behavior; numbers still need checking |
| Design inference | A reasoned interpretation of how systems connect | Useful for architecture, not a claim about IGG's internal implementation |
| KingofLords decision | An original choice for our game | This is the rule to implement after it is approved in the canonical rulebook |

**Never turn a community value into a KingofLords constant without balancing it.** Lords Mobile's progression, packs, boosts, troop counts and wait times are designed for its own online economy.

---

## 2. What makes Lords Mobile's structure distinctive

Lords Mobile combines multiple gameplay loops under one player identity:

1. Kingdom/Turf management and construction.
2. Resource production, storage and upkeep.
3. Research and long-term stat progression.
4. Troop training, formations, counter strategy and marches.
5. Hero collection and staged RPG combat.
6. Monster hunting and material farming.
7. Familiar collection, growth and army talents.
8. Leader equipment, jewels, sigils and loadout specialization.
9. Artifact collection and account-wide progression.
10. World-map exploration, gathering, scouting and NPC strongholds.
11. PvP, rally, reinforcement, defence and territorial objectives.
12. Guild cooperation and competitive live events.
13. Side modes such as Vergeway, Colosseum variants and special challenges.
14. Time-based projects, offline waiting, reports, rewards and notifications.

The systems are connected. A building upgrade may unlock research; research improves training or movement; gear improves the relevant activity; the army wins a battle; the battle supplies material; the material crafts better gear; and the improved gear enables a harder objective.

A shallow clone would copy individual screens. A useful reference study must capture the **dependency loops, state transitions, cost/time decisions and mode-specific rules**.

---

## 3. Core progression model

### 3.1 Player identity

One account anchors:
- named castle/kingdom;
- Player level and EXP;
- Might/Power summary;
- Leader;
- building levels;
- resource balances;
- research;
- troop inventory and deployments;
- Hero roster;
- Familiar roster;
- equipment and artifacts;
- Bag/inventory;
- guild membership;
- quests, events, reports and achievements.

Player level, Might, Castle level and Hero progression are distinct. They should not be combined into one generic level.

### 3.2 Progression gates

Lords Mobile introduces systems progressively through Skirmish/Kingdom chapters, Castle/Academy requirements and other feature conditions. Community references describe early unlocks for Hero Stages and Shelter, later Familiar progression, and higher-Castle features such as advanced buildings.

The design pattern is more important than copying the exact unlock numbers:
- teach one system at a time;
- make the central Castle/Keep meaningful;
- alternate economy, research, hero and military goals;
- avoid showing unusable features too early;
- represent unlock requirements as data.

### 3.3 Main gameplay loop

**Identify bottleneck → choose a project or deployment → spend resource/time/available units → receive an upgrade or result → unlock a harder activity → reinvest the result.**

The player should usually have more than one useful activity while a timer runs. Long waits are a pacing tool, not a substitute for gameplay.

---

## 4. City / Turf systems

### 4.1 City role

The Turf is the player's persistent home and primary management surface. It communicates progression, offers access to systems and provides a visual representation of the economy and army.

Buildings may be:
- fixed-position;
- permanent once constructed;
- resource producers;
- military facilities;
- research/utility hubs;
- advanced progression buildings;
- side-mode entrances.

The visual state of a building must agree with its data state: locked, available, building, ready, completed, damaged or inactive.

### 4.2 Building groups and their functions

| Group | Lords Mobile reference examples | What the system does |
|---|---|---|
| Central | Castle | Unlock gates, maximum building levels, troop/army capacity and city overview |
| Research | Academy | Technology tree, prerequisites, costs, time and effects |
| Diplomacy / coalition | Embassy, Battle Hall | Reinforcement, rally and coalition capacity |
| Trade | Trading Post, Cargo Ship, Bazaar | Resource exchange, rotating offers and event currency exchange |
| Protection | Vault, Shelter, Watchtower, Wall | Protect stock/leader, detect threats and defend Turf |
| Crafting | Workshop | Equipment, recipes, materials, gear progression |
| Resource production | Farm, Lumber Mill, Quarry, Mine, Manor | Food, Timber, Stone, Ore and Gold |
| Military | Barrack, Infirmary | Training, wounded troop storage and healing |
| Advanced | Prison, Altar, Treasure Trove, Mana Chamber | Specialized PvP, timed boosts, investment or late-game progression |
| Familiar | Monsterhold, Spring, Mystic Spire, Gym | Companion roster, Anima, Pacts/Skillstones and training |
| Collection / utility | Artifact Hall, Sanctuary, Hero Stages, Colosseum, Labyrinth, Synthesis Isle | Collection, recovery, hero combat and side activities |

Do not assume every building or mode must be part of KingofLords v0.1. Some are online/PvP-specific or belong to late-game progression.

### 4.3 Construction details

A build/upgrade action is not a simple button:
- validate prerequisites;
- validate the queue/slot;
- calculate cost and time;
- snapshot applicable bonuses;
- deduct costs exactly once;
- create a timed job;
- show a countdown;
- settle completion once;
- update level, visual, effects, unlocks and quest progress;
- create a report.

A building can have its own production storage. When storage is full, production may stop. This is separate from the central Vault's resource-protection function.

### 4.4 Castle overview

Official support describes the Castle as the primary progression building and notes that it exposes hourly resource production and hourly food upkeep. A useful city overview therefore needs more than the next-upgrade button:
- production rate per resource;
- upkeep;
- storage/capacity;
- troop/army capacity;
- building level caps;
- active queues;
- active bonuses;
- defensive status;
- next unlocks.

---

## 5. Resource economy

### 5.1 Core resources

| Resource | Typical purpose |
|---|---|
| Food | Army/population sustainment and selected recruitment costs |
| Timber | Building, equipment and siege-related recipes |
| Stone | Construction and fortification |
| Ore / Iron | Military, equipment and advanced construction |
| Gold | General progression, training, research or exchange |

Lords Mobile also contains specialized resources and currencies for Familiar, event, guild, artifact and advanced progression systems.

### 5.2 Three different kinds of value

Do not confuse:
1. **Live resources:** immediately available and subject to storage capacity.
2. **Inventory packs:** consumable items that turn into live resources when opened.
3. **Currencies/tokens:** balances with defined sources and sinks, often tied to a shop or event.

A reward chest is not a resource balance. It is an item with a reward table and a one-time opening transaction.

### 5.3 Production and storage

A producer needs:
- output rate;
- storage capacity;
- current stored amount;
- last settlement timestamp;
- applicable modifiers;
- active/inactive state.

Production is limited by free capacity. A full producer does not create hidden overflow value. The player should be able to tell why production stopped.

### 5.4 Food upkeep

Troop upkeep is a separate economy flow. Historical community documentation says food-negative status does not automatically kill troops in Lords Mobile. That exact behavior is version/context-sensitive and must not be blindly copied.

For KingofLords, the food-negative rule must be explicit. Never silently delete a player's offline army because the player did not open the game.

### 5.5 Resource sources and sinks

Sources include:
- city producers;
- map gathering;
- quests and event rewards;
- monster drops;
- battle loot;
- merchant exchange;
- inventory packs.

Sinks include:
- construction;
- research;
- training;
- healing;
- crafting;
- companion progression;
- travel/expeditions;
- event participation;
- trade.

A resource with no unique purpose is unnecessary complexity.

---

## 6. Research, Leader and stat progression

### 6.1 Research families

The reference tree includes Economy, Defense, Military, upgraded defense/military, Army Leadership, Military Command, Monster Hunt, Familiar, Familiar Battles, Wonder Battles, Gear, Sigils and late-game Mana/Awakening branches.

Research may:
- unlock a building, unit tier, formation, mode or feature;
- change production, storage or upkeep;
- change construction/research/training speed;
- change army size, capacity, travel or combat attributes;
- improve hunting, Familiar or siege systems.

Research is both progression and a dependency graph.

### 6.2 Leader and talents

Leader progression can combine:
- player level and EXP;
- talent points;
- talent trees/loadouts;
- equipment;
- army deployment status;
- titles and temporary boosts.

Talent effects must have a defined context. A construction talent must not accidentally affect Monster Hunt or army battle.

### 6.3 Might / Power

Might aggregates multiple progression sources. Community references describe sources such as buildings, research, troops, traps and Hero progression. It may rise or fall when units are trained/lost, structures change or progression changes.

Power should be explainable through a category breakdown, not stored as an arbitrary number independent from underlying systems.

### 6.4 Buffs and modifier conditions

A stat bonus is defined by more than its percentage:
- source;
- affected stat;
- eligible target;
- activity context;
- condition;
- duration;
- stacking group;
- calculation order;
- snapshot policy.

Examples of separate contexts include Leader-present battle bonuses, troop-family bonuses, Wonder/fort bonuses, Darknest bonuses, hunting bonuses, construction/research bonuses and Familiar effects.

---

## 7. Troops, training and army organization

### 7.1 Four core troop families

The official store description confirms four broad types:
- Infantry;
- Ranged;
- Cavalry;
- Siege.

The traditional counter cycle is between the first three families. Siege is specialized for fortifications and should not become a universal counter.

### 7.2 Troop tiers

Community references describe multiple troop tiers. Higher tiers are unlocked through progression/research and change power, costs and combat stats. Mixed-tier armies should preserve their tier identity; do not merge different tiers into one count if their statistics/casualty order differ.

### 7.3 Training

Training has separate variables:
- speed;
- batch capacity;
- parallel queue slots;
- hourly throughput;
- cost;
- completion time;
- upkeep after completion.

Training completion adds units once. A cancelled order must follow explicit refund rules.

### 7.4 Army capacity terminology

Keep these distinct:
- total owned troops;
- available troops;
- troops deployed;
- march slots;
- march capacity;
- carry capacity;
- garrison capacity;
- hospital capacity;
- rally/coalition capacity;
- training queue.

"Army Limit" is too ambiguous to use for all of these.

### 7.5 Formations

The official listing confirms six formations. Community references describe three Phalanx and three Wedge layouts:
- Infantry, Ranged and Cavalry Phalanx;
- Infantry, Ranged and Cavalry Wedge.

Formation geometry controls which troops are exposed first and how target selection and protection work. It is not simply a percentage buff. The simulator and renderer must read one shared formation definition.

### 7.6 Rally authority

Community Battle Hall documentation describes a rally leader/captain who controls the coalition. Contributing troops are not simply a sum of each owner's independent combat stats; the captain's stat context can govern the coalition under the documented rules. Contributions are locked after joining and cannot necessarily be recalled after dispatch.

This means a rally requires:
- captain authority;
- participant contribution records;
- join cutoff;
- capacity;
- a formation;
- stat snapshot;
- target snapshot;
- contribution lock;
- battle and return settlement.

---

## 8. Battle and casualty systems

### 8.1 Shared combat core, distinct mode policies

Lords Mobile has several combat contexts:
- field march/attack;
- home defence;
- gathering-node attack;
- scouting;
- Darknest rally;
- monster hunt;
- Hero Stage;
- Hero Colosseum;
- Army Colosseum;
- Guild Expedition;
- special events and Wonder battles.

They should not be forced into a single casualty/reward policy.

### 8.2 Deterministic resolution

Battle outcome should not depend on animation frame rate. A combat input should snapshot:
- attacker and defender;
- troop stacks and tiers;
- Hero lineup;
- Familiar/Armament effects;
- formation;
- research/talent/equipment;
- terrain and mode rules;
- battle seed;
- ruleset version.

The simulator resolves movement, target selection, cooldowns, damage, abilities, status effects, casualties and objective result. The renderer visualizes the event stream.

### 8.3 Casualty pipeline

A battle result may create:
- survivors;
- wounded;
- permanent casualties;
- protected/returned units;
- captured NPC leader;
- damaged traps/wall;
- resource loot;
- event points;
- report.

Infirmary capacity, Sanctuary rescue, battle location and mode rules can change the outcome. Darknest and Guild Expedition have special PvE/event rules. Army Colosseum is a no-real-loss simulation mode according to its official update description.

### 8.4 Darknest

Official historical IGG guidance describes:
- guild requirement;
- rallies with at least two participants;
- configurable muster times;
- no Shield disable/Battle Fury activation from the Darknest attack;
- Dark Essence reward;
- failed encounter resetting to normal;
- special casualty routing when Infirmary/Sanctuary space is available.

The official guide also describes scouting the defending leader and using leader/troop composition to infer the likely troop types. Its exact numerical rules are historical, but the scouting/formation relationship is a useful design reference.

### 8.5 Drill and reports

A no-cost Drill mode can compare formations and army composition without spending resources or causing permanent losses. Reports should reconcile starting units, damage, wounds, deaths, survivors, reward and source IDs.

---

## 9. Hero systems

### 9.1 Two battle contexts

Heroes participate in:
1. Hero Stage / Hero Arena RPG combat as individual units;
2. army command / war systems through applicable Battle Skills and leadership bonuses.

These contexts need distinct stat calculations and deployment conditions.

### 9.2 Hero progression tracks

- level and EXP;
- rank/trophies;
- grade/medals;
- skill levels;
- equipment;
- Battle Spirit (late-game);
- Hero Armaments (late-game).

A hero must have a stable ID and a role/class. Duplicate selection and conflicting assignments must be prevented.

### 9.3 Hero Stages

Community references describe Normal, Elite and Challenge modes, up to five unique Heroes, stamina costs, crowns based on survival/performance, Elite medal farming and Sweep for eligible cleared stages. Older guides describe waves and time limits; exact current values require client verification.

Hero Stage is not only combat. It is a progression economy that:
- unlocks free Heroes;
- grants EXP and trophies;
- provides medal sources;
- unlocks later stages and modes.

### 9.4 Hero Colosseum versus Army Colosseum

They are separate modes:
- Hero Colosseum: Hero roster/lineups and Hero battle rules.
- Army Colosseum: troop armies, formation/ratio restrictions, seasonal conditions and a no-real-troop-loss policy in its official update description.

Never reuse one lineup type, ranking or battle report for both modes.

### 9.5 Limited Challenge

A time-limited Hero Stage variant uses special constraints such as required Heroes, survival requirements or altered battle rules. It is not equivalent to normal campaign farming.

---

## 10. Familiar / companion progression

### 10.1 Building and resource structure

Historical official-origin material describes:
- Monsterhold for Familiar management;
- Spring for Anima;
- Mystic Spire for Pacts/Skillstones;
- Gym for training.

### 10.2 Growth and abilities

Community references describe Hatchling → Adult → Elder growth, runes/fragments, skillstones and Familiar EXP. Certain Elder Familiars can be awakened for Army Talents. The historical official FAQ says Familiar Battle Slots are unlocked through Academy research and up to five can be used.

### 10.3 Ability contexts

A Familiar may provide:
- passive economy;
- support ability;
- army passive;
- conditional battle trigger;
- Familiar battle effect.

Do not combine everything into one generic "companion power" stat. Save and evaluate each ability according to its context and trigger condition.

---

## 11. Equipment, jewels, sigils, artifacts and Hero Armaments

### 11.1 Leader Equipment

IGG's official equipment guide lists separate equipment recommendations for construction, research, gold production, Monster Hunt, Familiar progression and troop-family battle builds. The lesson is **specialization and context**, not the exact named gear set or numeric boosts.

### 11.2 Jewels and Sigils

Historical official Jewel guidance describes grades, fusion, socket restrictions and a distinction between Jewel sockets and Sigil sockets. Current counts/values may differ. KingofLords should maintain distinct data types and slot rules if both systems are added.

### 11.3 Artifact Hall

Artifacts add collection progression and stat bonuses. Community catalogues describe rarity, level, stars/enhancement, blessing and set milestones. Some effects are conditional, such as Leader-present, Battle Fury, Wonder or general attack. Do not collapse those conditions into one universal stat.

### 11.4 Heroic Saga, Battle Spirit and Hero Armaments

Release notes indexed for 2026 describe Heroic Saga unlocking after a Hero reaches Rank 8 and unlocks Battle Spirit. Saga Quests assign Heroes and provide Saga EXP/rewards. The listed materials include Dragonscales, Recast Dice and Battle Spirit items.

The November 2026 community guide describes:
- Silver Dragonscale: full effect-set reroll preview;
- Gold Dragonscale: selected-slot reroll preview;
- Recast Dice: change a selected effect value;
- separate Dice families by troop type;
- Armament Points;
- Saga grade and assignment progression;
- Battle Spirit's Hero Colosseum role.

This is a late-game loop and should not enter KingofLords' first playable slice. For details and confidence labels, see Part XXVII of the Deep Systems Audit.

---

## 12. World map, gathering, monster hunt and exploration

### 12.1 Map objects

The world map includes:
- castles/settlements;
- resource tiles;
- monsters;
- Darknests/NPC strongholds;
- Wonders/forts;
- terrain/biomes;
- troop markers;
- bookmarks and reports.

Map objects need stable coordinates/IDs and visibility state.

### 12.2 Gathering

A gathering mission has:
- selected army;
- travel route/time;
- target node stock/level;
- gathering rate;
- carry capacity;
- material drop table;
- return travel;
- reward settlement.

Gathering speed and carrying capacity are different variables. Higher-level resource tiles can offer different throughput and material-grade opportunities in community references.

### 12.3 Monster Hunt

The hunt system combines:
- dedicated energy pool;
- regeneration;
- Hero lineup;
- monster-specific resistance/weakness;
- energy cost and possible multi-hit;
- consecutive-hunt chain bonus;
- target availability;
- reward/loot;
- guild gift in online mode.

Offline KingofLords must not simulate a target being killed by a real player. It needs deterministic target reservation or an explicit AI competition/cancellation rule.

### 12.4 Strongholds / Darknest-like objectives

These are special PvE encounters with rally/muster windows, scouting, fixed or seeded enemy composition, special casualty policy and unique rewards. They should not use normal PvP shield/fury/casualty behavior.

---

## 13. Guild and event systems

### 13.1 Guild systems

Reference guild mechanics include:
- roles and permissions;
- member list;
- chat/diplomacy board;
- gifts;
- guild quests;
- help/time reduction;
- resource supply;
- reinforcement/garrison;
- rallies;
- guild currency/shop;
- competitive events and territory.

Offline KingofLords can simulate Council AI roles, contribution, aid, rally support and campaign objectives. It cannot honestly claim real multiplayer.

### 13.2 Event architecture

A recurring event typically has:
- schedule;
- eligibility;
- registration;
- active phase;
- objectives;
- scoring;
- milestone thresholds;
- rewards;
- result/settlement;
- claim window;
- archive.

Each event is a mode-specific ruleset. Do not hard-code event schedules into the core game loop.

### 13.3 Important event patterns

| Event/mode | Distinctive mechanic | KingofLords opportunity |
|---|---|---|
| Solo/Hell Event | Time-boxed individual objective scoring | Solo challenge |
| Guild Fest | Quest board, attempts, deadlines and combined guild score | Council festival |
| Guild Bash | Contributions unlock special monster summons | Council Hunt |
| Guild Showdown | Registered snapshots and bracket battles | Council Championship |
| Guild Expedition | Territory/Keep occupation and special casualty rules | Frontier Campaign |
| Kingdom Reckoning | 1v1 realm competition and delayed merger | Realm War campaign |
| Vergeway | Card deployment, Aether and lane objectives | Frontier Defense |
| Limited Challenge | Constrained Hero puzzle | Trial of Command |
| Hero Colosseum | Hero lineup competition | Hero Arena |
| Army Colosseum | Troop lineup/formation tournament | War College |
| Heroic Saga | Hero assignment quests and long-term reward loop | Heroic Chronicle |

### 13.4 Guild event details worth retaining

- Guild Fest: accepted quest attempts, deadlines, abandoned/expired tasks and unclaimed board entries have different outcomes.
- Guild Bash: group progress unlocks boss summoning; summon, contribution and kill rewards are distinct.
- Guild Showdown: registration locks participant stat snapshots; changing gear after the cutoff should not alter registered battle state.
- Guild Expedition: different healing/casualty/exit rules can apply than normal Kingdom battles.
- Kingdom Reckoning: event score, faction result and later realm transition are different states.
- Vergeway: card/Aether economy is separate from city resources and Hero Stamina.

---

## 14. Inventory, reports, time, save and updates

### 14.1 Inventory taxonomy

The Bag is a typed inventory, not a generic list:
- unique;
- resource packs;
- speed-ups;
- combat consumables;
- chests;
- equipment;
- materials;
- Hero items;
- Familiar items;
- jewels/sigils;
- artifact/relic items;
- event tokens.

Every use/open/convert operation needs a unique transaction ID and explicit overflow behavior.

### 14.2 Mail and reports

Reports may include system notices, battle results, gathering, construction/research completion, rewards and council messages. Reading/deleting a report is not the same as claiming its reward. Critical report data should survive ordinary inbox pruning.

### 14.3 Timers

Construction, research, training, healing, gathering, travel, Heroic Saga, Familiar training, event schedule and temporary buffs are different job/pool types.

Use timestamps, not per-second background loops. Every timed job has a state, target, cost snapshot, start, completion, ruleset version and one-time settlement marker.

### 14.4 Save and update

Save files require:
- schema version;
- unique IDs;
- atomic write;
- backup;
- migration tests;
- integrity checks;
- no update overwrite of user save;
- backward compatibility policy.

The offline client clock can be changed. This is an accepted single-player limitation; competitive online timers must later be server-authoritative.

---

## 15. What should be borrowed as a design pattern, and what should not

### Reusable abstract patterns

- city building and upgrade prerequisites;
- timed projects;
- production/storage/upkeep;
- research dependency trees;
- troop counter and formations;
- march/gather/travel loops;
- Hero campaign and roster progression;
- companion passives and triggers;
- specialized equipment contexts;
- collection bonuses;
- boss/stronghold PvE;
- rally/council cooperation;
- quest/event scoring;
- mode-specific battle/casualty policies;
- result reports and reward claims;
- offline progression through timestamps.

### Do not copy

- IGG source code or proprietary implementation;
- Lords Mobile art, animation, UI layout, sounds or music;
- its character/monster names, lore, dialogue, maps and exact stage content;
- exact balancing tables or commercial pack design;
- proprietary or trademarked branding.

KingofLords must have original world, names, heroes, monsters, buildings, assets, UI, story, numerical balance and progression.

---

## 16. Research gaps and confidence

The Deep Systems Audit keeps 40+ direct-client verification items and a 116+ source register. These include exact current unlock tables, troop stats, modifier stacking, hero and familiar ability conditions, event reset times, exact drop rates, tile rates and latest event rules.

Do not claim complete numerical parity. Use the documented patterns to design KingofLords and verify the remaining live-client facts only when exact matching is needed.

**Primary reference links**
- [Official IGG Game Tips hub](https://lordsmobile.igg.com/project/game_tool/)
- [Official Google Play listing](https://play.google.com/store/apps/details?id=com.igg.android.lordsmobile)
- [Official Apple App Store version history](https://apps.apple.com/us/app/lords-mobile-kingdom-wars/id1071976327)
- [Lords Mobile Deep Systems Audit](LORDS_MOBILE_DEEP_SYSTEMS_AUDIT.md)

**This knowledge base is reference knowledge. It does not mean KingofLords has implemented or tested these systems yet.**
