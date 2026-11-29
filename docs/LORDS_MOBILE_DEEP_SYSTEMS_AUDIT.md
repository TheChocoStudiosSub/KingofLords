# KingofLords — Deep Systems Audit & Implementation Specification

> **Document type:** Deep reverse-design audit and implementation requirements  
> **Audit date:** 30 November 2026  
> **Target repository:** TheChocoStudiosSub/KingofLords  
> **Branch:** main  
> **Reference game:** Lords Mobile by IGG  
> **KingofLords target for testing:** Offline-first Windows strategy game, AI-controlled rivals, lightweight 2D presentation  
> **Status:** Design audit; no runtime implementation has been audited or tested yet.

---

## 0. What this document does and does not claim

This document expands the first system inventory into a much deeper mechanical and engineering audit. It records the reference game's major systems, important secondary rules, state transitions, dependencies, edge cases, and proposed KingofLords equivalents.

It is not a claim that KingofLords has achieved feature parity with Lords Mobile. The repository currently contains design documentation only. There is no game client, save system, battle simulator, or executable to test for software bugs yet.

It is also not possible to guarantee zero bugs from a design audit. The purpose is to discover ambiguity before code exists, define invariants, and create a regression checklist that can be run when each subsystem is implemented.

### Evidence confidence labels

- **Official/current:** The feature is visible in the official IGG support material or the official store listing currently available at the audit date.
- **Official/older:** It comes from an official IGG guide or FAQ published years ago. Useful for understanding the design, but exact values and availability may have changed.
- **Community-documented:** It comes from the Lords Mobile community wiki or a third-party guide. Often detailed, but can be stale, incomplete, or inconsistent with the newest client.
- **Design inference:** A mechanical interpretation based on observed system descriptions.
- **KingofLords decision:** An original design choice proposed for our game, not a claim about Lords Mobile.

### Research limitations

Some Fandom pages return access errors to automated readers, so those systems were cross-checked through search excerpts, the official IGG guide hub, IGG support snippets, current store metadata, and other accessible guides. The official Google Play listing was updated on 27 November 2026 and describes the game as online-only, with 4 troop types, 6 troop formations, a 5-hero RPG campaign, artifacts, guild expedition, and 3D animated battles. That is a current feature snapshot, not a full technical specification.

The detailed numbers in community guides must never be copied blindly into KingofLords. They are useful to understand relationships and edge cases, not to define our balance.

---

# PART I — GAME STRUCTURE AND PROGRESSION

## 1. Genre structure and the complete player loop

Lords Mobile combines several genres in one account:

1. **4X / kingdom management:** build, expand, research, exploit resources, and compete.
2. **Idle-time management:** start projects, leave the game, and return after timers complete.
3. **Real-time strategy:** dispatch troops, choose formations, scout, gather, attack, defend, and coordinate rallies.
4. **Hero RPG:** collect and improve heroes, form a team, and clear staged battles.
5. **Collection/progression:** equipment, jewels, familiars, artifacts, materials, and upgrade currencies.
6. **Social/live operations:** guilds, gifts, quests, rankings, timed events, and kingdom-wide wars.

The important design feature is that these loops share inputs and outputs. They are not independent minigames.

### Reference loop map

| Player action | Immediate cost | System result | Long-term value |
|---|---|---|---|
| Upgrade a resource building | Resources + time | Higher output and storage | Faster future progression |
| Research economy | Resources + time | Production / speed / capacity boost | Compounds across future projects |
| Train troops | Resources + time + food upkeep | Army power and march options | PvE, defense, PvP |
| Clear hero stage | Hero stamina | EXP, medals, trophies, unlocks | Stronger hero team |
| Hunt a monster | Hunt energy + hero lineup | Materials / reward chest | Equipment progression |
| Gather a map tile | March slot + troops + travel time | Resources and materials | Economy and crafting |
| Forge equipment | Materials + gold + workshop access | Leader loadout boost | Faster economy or stronger army |
| Upgrade familiar | Anima / pact / rune / fragments + time | Passive or active effect | Economy and combat |
| Join guild activity | Social coordination | Help, gifts, rally, event rewards | Lower friction and larger goals |
| Finish timed event | Planning + resource commitment | Milestone rewards | Accelerated progression |

### Core KingofLords loop

The player should repeatedly make a meaningful choice:

**Choose a bottleneck → spend a limited resource or queue → receive a measurable improvement → unlock a new option → use the improvement to take on a harder task.**

A feature is not ready merely because its screen exists. It must consume or produce something that matters in another system.

## 2. Account, player identity, and save progression

### Reference behavior

A player profile is the anchor for:
- player name and castle identity;
- player level and EXP;
- overall Might and category breakdown;
- Leader and talents;
- hero collection;
- army and troop counts;
- equipment, jewels, and artifacts;
- resources and inventory;
- guild membership and contribution;
- quest/event progress;
- bookmarks, reports, and account settings.

Official community FAQ material describes the player's Castle as being named after the player and explains that player EXP is earned from Hero Stages, Skirmish Stages, monster hunts, battles, and Turf/Admin/Guild quests.

The official help FAQ also describes account linking and account switching. These are online account functions and are not a requirement for the offline test build.

### Small details worth preserving

- Changing the player name should update all views where the kingdom/castle name appears.
- A profile needs both a display name and a stable internal ID. Display names must not be used as database keys.
- Statistics should be derived from source systems or stored as a reconciled snapshot, not independently incremented in unrelated code paths.
- A report should record which player, army, hero lineup, target, and game-state version produced it.
- A save must have a schema version and creation/update timestamps.
- The game must distinguish a current active save from a backup save.
- Player level, power, and unlock progression are separate measures. Do not collapse them into one number.

### KingofLords decision

For offline testing:
- one local profile with an editable Lord name;
- one stable local Player ID generated once;
- profile XP and level;
- a Power score broken down into City, Research, Troops, Heroes, and Collection;
- a permanent activity log and a limited recent-report inbox;
- no account login requirement;
- optional additional save slots after the first stable release.

**Invariant:** A display-name change must never create a new kingdom or disconnect the save.

## 3. Tutorial, Skirmish, Kingdom Chapters, and unlock gates

### Reference pattern

Lords Mobile uses staged tutorial/progression gates. Several systems unlock after completing specific Skirmish or Kingdom chapters, sometimes together with Castle-level requirements. Examples documented by community sources include:
- Hero Stages appearing after Skirmish 2;
- Shelter unlocking after Skirmish 3;
- Familiar infrastructure becoming available after Skirmish 8;
- several advanced buildings becoming available after both chapter and Castle-level requirements;
- Colosseum unlocking at Castle level 10 in community documentation;
- Treasure Trove requiring a later Kingdom chapter and Castle level 15 in community documentation.

The exact unlock table is version-sensitive and must be checked against a current client before trying to reproduce its progression.

### What the pattern accomplishes

- Introduces one system at a time rather than displaying every menu immediately.
- Gives the player a reason to upgrade the central Castle.
- Alternates construction, research, hero stages, and military milestones.
- Teaches actions through context instead of a long manual.
- Prevents players from spending resources on systems they cannot yet use.

### KingofLords decision

Use an original campaign structure:
- **Founding Chapter:** town basics, first farm, wood, stone, and Keep upgrade.
- **Supply Chapter:** storage, production, merchant, and first research.
- **Defence Chapter:** wall, watchtower, barracks, and a basic enemy raid.
- **Expedition Chapter:** world map, scouting, resource node, and travel timer.
- **Hero Chapter:** recruit first heroes and clear a tactical stage.
- **Beast Chapter:** unlock companion system.
- **War Council Chapter:** army formation, siege, and AI rally.
- **Relic Chapter:** equipment and relic progression.

Unlock rules should be represented as data, not scattered if-statements.

### Unlock rule format

Each unlock should contain:
- unique unlock key;
- human-readable description;
- prerequisite IDs;
- optional building level requirement;
- optional chapter/stage requirement;
- optional player-level requirement;
- reward or unlocked feature IDs;
- whether it is mandatory or optional;
- whether it can be repeated;
- migration behavior for old saves.

**Invariant:** A feature may not appear as usable before all required prerequisites are satisfied. A previously unlocked feature must not become locked by a save migration unless the design explicitly says so.

---

# PART II — CITY, BUILDINGS, AND ECONOMY

## 4. Turf / city layout and building placement

### Reference pattern

The Turf is the player's home city. It contains a fixed Castle, fixed utility structures, permanent structures, and buildable resource/military/advanced structures. Community documentation distinguishes fixed buildings from permanent buildings:
- fixed buildings have a predetermined position;
- permanent buildings cannot be demolished or moved after being built;
- some resource and military building categories share a maximum total slot count.

The city is not only decorative. Its layout shows the player's progress and provides access to most management systems.

### KingofLords decision

Use a 2D top-down or restrained isometric city scene. A city object must have:
- unique building instance ID;
- building definition ID;
- grid coordinate or fixed anchor;
- facing/rotation if applicable;
- level;
- current state;
- construction job reference;
- animation state;
- cosmetic variant;
- interaction hitbox.

Avoid making placement purely decorative if the game later needs city layout strategy. For the first test release, fixed positions are acceptable and reduce placement bugs.

### Placement and layout edge cases

1. Two buildings must not occupy the same reserved cell.
2. Fixed buildings cannot be moved by dragging.
3. Permanent buildings cannot be demolished.
4. A building being upgraded cannot also be moved, sold, or demolished.
5. A building that unlocks a feature cannot be placed in a state that makes the feature inaccessible.
6. The selected building must remain selected when its panel is opened, but selection must clear when the player exits city mode.
7. A building's art level must match its actual data level.
8. If a building's level changes after save/load, its world sprite and tooltip must update together.
9. Building hitboxes must not block nearby building interactions.
10. UI overlays must not intercept city clicks after being closed.

## 5. Building registry: purpose and implementation requirements

The following is a system-level building audit. Names in the KingofLords column are examples of original naming, not final lore.

### Central / standard buildings

| Lords Mobile reference | Reference role | KingofLords equivalent | Detailed behavior to implement |
|---|---|---|---|
| Castle | Main progression gate and army capacity | Keep / Royal Keep | Gates city level, unlocks, maximum building levels, troop limits, and chapter progression |
| Academy | Research tree | Grand Library | Hosts technology nodes, prerequisites, cost, queue, duration, and effects |
| Embassy | Guild functions and allied reinforcement | Envoy Hall | Offline version manages Royal Council allies and reinforcement requests |
| Trading Post | Guild resource supply | Grand Market | AI trade contracts; later player-to-player supply |
| Vault | Protects a capped amount of resources from plunder | Treasury Vault | Protects a defined amount of each resource during AI raids |
| Watchtower | Incoming threat and scout information | Lookout Tower | Detects incoming army, destination, size estimate, and arrival time according to observation level |
| Workshop | Equipment crafting/upgrading | Royal Forge | Recipes, materials, gear grade, inventory, filtering, and presets |

### Resource buildings

| Lords Mobile reference | Produces | Important small behavior | KingofLords equivalent |
|---|---|---|---|
| Farm | Food | Production and storage increase on upgrade; troop upkeep consumes food; full storage stops output | Farmstead |
| Lumber Mill | Timber | Production has an output/storage cap | Timber Yard |
| Quarry | Stone | Production has an output/storage cap | Stone Quarry |
| Mine | Ore | Production has an output/storage cap | Iron Mine |
| Manor | Gold | Gold is a separate resource with different sinks; historically associated with troop training speed | Mint / Manor |

**Important economy detail:** Community guides describe separate storage limits at resource production structures, with production stopping when storage reaches capacity. Farm documentation also describes troop food upkeep and the special case of food-negative status. The current support material says Castle can display hourly resource production and hourly food upkeep. These details are much more important than simply drawing a farm animation.

### Military buildings

| Lords Mobile reference | Reference role | KingofLords equivalent | Detailed behavior |
|---|---|---|---|
| Barrack | Train troops | Barracks | Training queues, troop selection, batch size, training capacity, training duration, cancel/refund rule |
| Infirmary | Hold/heal wounded troops | Field Hospital | Capacity, wounded queue, healing cost, healing duration, overflow casualties |
| Castle Wall | Defend city | Ramparts | Wall HP, repair, siege damage, defensive equipment/traps |
| Manor | Gold production and training-related boost | Mint / Manor | Resource production and optional training boost if balanced |

### Advanced buildings

| Reference | Role | KingofLords equivalent | Detailed behavior |
|---|---|---|---|
| Altar | Temporary army boosts tied to captured-leader execution | Oath Shrine | Original alternative: consume boss trophies or campaign tokens to activate a timed war blessing |
| Battle Hall | Rally capacity and coalition management | War Council Hall | Determines AI support party size and rally capacity |
| Prison | Captured enemy leaders and execution timer | Captive Tower | Offline mode captures named enemy commanders only in scripted campaigns; never captures real players |
| Treasure Trove | Long-term deposit with interest | Royal Reserve | Optional investment contract with maturity date and explicit guaranteed return |
| Mana Chamber | Special resource / advanced system | Arcane Repository | Introduce only if a real late-game system needs it |

### Familiar-support buildings

| Reference | Role | KingofLords equivalent | Detail |
|---|---|---|---|
| Monsterhold | Familiar management hub | Beast Sanctuary | Companion roster, level, growth, active skill, passive effect |
| Spring | Anima production | Spirit Well | Produces a companion-specific resource only if the resource has meaningful uses |
| Mystic Spire | Pact/skillstone merging | Summoning Spire | Converts earned materials into companion contracts and skill catalysts |
| Gym | Familiar and hero training slots | Training Grounds | Assign trainees, queue duration, slot count, and training result |

### Utility / activity buildings

| Reference | Role | KingofLords equivalent | Offline adaptation |
|---|---|---|---|
| Hero Stages | Hero RPG campaign | Heroic Trials | Five-hero squad, wave-based encounter, medals, trophies, crowns |
| Colosseum | Ranked five-hero battles | Champion Arena | Local AI opponents, attack/defence lineup, local seasons |
| Cargo Ship | Rotating resource-for-item exchange | Merchant Caravan | Offer rotation with expiry, lockable offers, exchange costs |
| Bazaar | Event item exchange | Event Exchange | Seasonal currency for fixed rewards |
| Labyrinth | Chance/maze PvE reward mode | Ancient Labyrinth | Path choices, encounters, risk/reward, boss |
| Sanctuary | Wounded troop recovery | Sanctuary of Valor | Recover a limited casualty subset with cost and timer |
| Shelter | Protect leader and a march for a duration | Safe Garrison | Offline preparation mechanic that protects army from a scheduled AI raid |
| Synthesis Isle | Advanced synthesis | Alchemy Island | Optional crafting or material conversion |
| Artifact Hall | Collection/stat bonuses | Relic Archive | Collect, level, enhance, set bonuses with transparent effects |

### Building data fields

Every building definition should describe:
- ID and display key;
- category;
- maximum level;
- whether position is fixed;
- whether it can be demolished;
- allowed city cells;
- build cost by level;
- build duration by level;
- prerequisite building levels;
- prerequisite research;
- unlock requirements;
- production amount and period;
- storage capacity;
- boost type and magnitude;
- action slots or queue slots;
- visual stage by level;
- sound/event hooks;
- save migration behavior.

### Building instance fields

Each placed building should store:
- building instance ID;
- definition ID;
- level;
- upgrade state;
- current job ID;
- stored production;
- last production settlement timestamp;
- coordinate;
- cosmetic variation;
- integrity/HP if applicable.

Do not store derived values such as total production rate if they can be recalculated from definitions and active boosts. If cached for speed, cache must be rebuilt after load and after every relevant change.

## 6. Construction and upgrade timer system

### Reference pattern

Construction has:
- building level;
- resource cost;
- base construction time;
- construction speed modifiers;
- guild help/time reduction in the online guild system;
- speed-up items;
- completion rewards/Might;
- possible demolition behavior for certain buildings.

Community documentation provides the construction-speed model as base time divided by one plus accumulated speed percentage. The exact rules for all modifiers and help interactions can change by game system and version.

### Construction state machine

Allowed states:
1. **Locked:** prerequisites are not met.
2. **Available:** can be built/upgraded.
3. **Queued:** waiting for an available worker/slot, if queues are introduced.
4. **Building:** timer is active.
5. **Ready:** completion timestamp has passed, but state has not yet been settled.
6. **Completed:** effects and level have been applied.
7. **Cancelled:** project was cancelled under explicit refund rules.
8. **Demolishing:** demolition timer active, if supported.
9. **Demolished:** building removed and its consequences settled.

### Start-up transaction

When the player presses Upgrade:
1. Validate the building exists.
2. Validate no conflicting project is active.
3. Validate prerequisites.
4. Recalculate the cost from authoritative game data.
5. Validate resources.
6. Calculate duration from base duration and current bonuses.
7. Deduct resources exactly once.
8. Create a unique job ID.
9. Save start and completion timestamps.
10. Attach the job ID to the building.
11. Emit a single construction-start event.

If any step fails, no resource should be deducted.

### Completion transaction

When now >= completion timestamp:
1. Lock the job from duplicate processing.
2. Verify job is still active and target building still exists.
3. Apply new building level exactly once.
4. Recalculate building effects.
5. Unlock new content.
6. Award progress/quest/XP/Might if appropriate.
7. Write a completion event/report.
8. Mark job completed.
9. Clear active-job pointer.
10. Save atomically.

### Critical edge cases

- Player closes the game one second before completion.
- Player reopens the game after completion.
- Player's system clock moves backwards.
- Player's clock jumps forward by months.
- Two completion checks occur in the same frame.
- A save is written after resource deduction but before job creation.
- An update changes building cost tables while an old job is active.
- A building is removed by a migration or broken save.
- The user tries to start two jobs in a single queue.
- A speed-up reduces the remaining time to zero.
- A bonus is equipped after a job starts.
- A bonus expires while the job is running.
- A building upgrade completes while another dependent system is opening.
- A player clicks the upgrade button repeatedly.
- A resource value is zero, negative, NaN, or exceeds storage.

### KingofLords formula decision

Use one explicit duration calculation service:

FinalDuration = max(MIN_DURATION, ceil(BaseDuration / (1 + SumOfApplicableSpeedBonuses)) - FlatTimeReductions - AppliedSpeedUps).

All values are stored internally as integer milliseconds or seconds, never floating-point display strings.

Rules:
- percentage bonuses use a canonical decimal representation;
- only bonuses with the correct category apply;
- each modifier has an explicit stacking group;
- additive vs multiplicative stacking is declared by the bonus definition;
- time cannot become negative;
- a speed-up cannot be applied beyond remaining time;
- the UI displays the exact final remaining time before confirmation;
- changing equipment after a job begins affects only future jobs unless a deliberate dynamic rule says otherwise.

**Do not copy the exact Lords Mobile timing tables.** Design our own durations to suit a single-player game with no monetized speed-up pressure.

## 7. Resource economy and storage

### Reference resource categories

Common Turf resources:
- Food;
- Timber;
- Stone;
- Ore;
- Gold.

Additional resources exist for specialized systems, including familiar-related and special-event currencies. The game also uses premium currencies and item categories.

### Small details that make the economy work

1. Production rate and storage capacity are different statistics.
2. A building may have a full storage and stop producing even while its animation continues.
3. Resource building upgrades may affect both hourly output and storage.
4. Troop food upkeep can exceed food production. Community documentation describes a food-negative state that does not directly kill troops in Lords Mobile; KingofLords must not assume that rule without choosing it explicitly.
5. A Vault protects only a capped quantity; it does not protect every stored resource.
6. Gathering competes with city production as a way to acquire materials.
7. Resource packs/items may be stored in inventory without contributing to live storage until used.
8. Different resource sinks need separate purposes, or the economy becomes a single number with cosmetic icons.
9. Resource rewards can be granted by battle, quests, events, market exchange, gathering, and loot.
10. A resource counter must display current amount and maximum capacity.

### KingofLords resource policy

Use five core resources initially:
- Food: population and army sustainment;
- Timber: basic construction and siege equipment;
- Stone: buildings and fortifications;
- Iron: weapons, armour, military research;
- Gold: training, recruitment, trade, and selected upgrades.

Optional late-game materials should be introduced one at a time and only when a new mechanic needs them.

### Production settlement

For each producer:
- ratePerHour;
- capacity;
- currentStored;
- lastSettledAt;
- activeModifiers;
- active/disabled status.

Production during elapsed seconds:
Produced = ratePerSecond × elapsedSeconds.

Actual production:
Actual = min(Produced, capacity - currentStored).

Store lastSettledAt after every settlement. Never loop over every offline second.

### Consumption settlement

If food upkeep is enabled:
- calculate upkeep from active troop count and unit definition;
- calculate consumption across elapsed time;
- define whether food can become negative;
- define whether negative food affects training, morale, desertion, or no military stat;
- never silently delete troops because the player was offline;
- surface the rule during onboarding.

### Economy invariants

- resource amount cannot be negative after a successful transaction;
- storage cannot exceed capacity;
- overflow behavior must be deterministic;
- a full storage does not produce hidden overflow rewards;
- consumption is settled before new production or according to one explicitly chosen consistent ordering;
- trade cannot mint value through rounding;
- inventory packs and live resources remain separate;
- a failed purchase/upgrade leaves all resource totals unchanged.

### Resource sources and sinks

| Resource | Main sources | Main sinks |
|---|---|---|
| Food | Farm, gathering, quests, loot | Army upkeep, selected recruitment |
| Timber | Lumber Yard, map nodes, reward | Buildings, training, equipment |
| Stone | Quarry, map nodes, reward | Buildings, fortifications |
| Iron | Mine, map nodes, loot | Military upgrades, gear, siege |
| Gold | Mint, quests, trade, reward | Research, training, merchant, crafting |

This is a design proposal. It is not a claim about Lords Mobile's exact cost recipe for every action.

## 8. Resource tile gathering and logistics

### Reference pattern

Players find resource nodes on the Kingdom Map and dispatch an army. The army travels to the node, gathers for a period, and returns with resources. Gathering can also drop equipment materials. The amount carried is limited by army capacity. Community documentation describes node levels and refresh behavior; the official FAQ describes the travel/return flow and resource reports.

Some community-documented rules:
- resource nodes appear at different levels;
- higher-level tiles can provide faster gathering per unit of resource and/or different material grades;
- two armies competing for the same node are resolved by arrival order;
- a node can respawn after being fully gathered;
- gathering capacity depends on army capacity;
- material drops are an additional reason to gather, not just raw resource.

### KingofLords expedition state machine

1. **AvailableNode:** node exists and has remaining stock.
2. **Marching:** selected army travels to node.
3. **Arrived:** army reaches node.
4. **Gathering:** collection timer active.
5. **Returning:** army travels home.
6. **Completed:** reward settles into city storage/inventory.
7. **Interrupted:** event or AI threat interrupts the mission.
8. **Cancelled:** allowed only before a defined cutoff.

### Required dispatch validation

- available march slot;
- army has at least one eligible unit;
- hero/commander slot rules valid;
- target node still exists;
- node is not occupied beyond capacity;
- selected units are not already in another march;
- carry capacity is calculated before dispatch;
- route time is non-negative;
- travel modifiers apply once;
- resource storage overflow behavior is shown before dispatch.

### Important edge cases

- The player returns while the army is marching.
- Target node is depleted before arrival.
- Node is removed by region simulation.
- Player has no space for collected resource.
- A march returns after the save has been migrated.
- An army is injured while gathering.
- A troop count is changed by another system while assigned to the march.
- The same unit appears in two march records due to corrupted save.
- Travel speed changes after departure.
- The player changes the system clock.
- The game crashes between reward settlement and march completion.

### KingofLords rule

A troop unit belongs to exactly one location/state at a time:
- garrisoned;
- in training (not yet owned);
- marching;
- gathering;
- attacking;
- defending;
- healing;
- sheltered;
- dead.

No unit may be counted in two states simultaneously.

---

# PART III — RESEARCH, LEADER, AND PROGRESSION

## 9. Research trees and dependencies

### Reference tree families

Community research indexes document these branches:
- Economy;
- Defense;
- Military;
- Upgrade Defenses;
- Upgrade Military;
- Army Leadership;
- Military Command;
- Monster Hunt;
- Familiars;
- Familiar Battles;
- Wonder Battles;
- Advanced Wonder Battles;
- Sigils;
- Gear;
- Mana Awakening.

The official game tip hub separately provides tools such as Speed Up Calculator, Project Calculator, Training Calculator, Gym Calculator, EXP Calculator, Equipment Simulator, Army Calculator, and Migration Search. This is a useful indication of how interdependent the systems are.

### What each research family is responsible for

| Research family | Typical effects |
|---|---|
| Economy | Production, storage, gathering, construction, research and logistics efficiency |
| Defense | Wall, traps, repairs and defensive capability |
| Military | Unit attack/defence/HP, training speed, troop tier unlocks and travel |
| Upgrade Defenses | Advanced traps, wall and defense systems |
| Upgrade Military | Army statistics, talent/loadout convenience, specialized military features |
| Army Leadership | Formations, army capacity, march/gather/supply and army support |
| Military Command | Advanced army size, combat command and special military unlocks |
| Monster Hunt | Hunt energy, hunt damage, hunt travel and efficiency |
| Familiars | Pact access, familiar growth and resource processing |
| Familiar Battles | Familiar battle slots, attack/support mechanics and familiar combat |
| Wonder Battles | Siege/occupation/rally benefits for special objectives |
| Advanced Wonder Battles | Higher-level objective/war specialization |
| Sigils | Equipment or military modifier sockets |
| Gear | Unlocks or advances equipment-related systems |
| Mana Awakening | Late-game awakening/specialized progression |

### Research node schema

Every node requires:
- research ID;
- tree ID;
- display name;
- maximum level;
- level-specific cost;
- level-specific duration;
- prerequisites;
- building prerequisites;
- unlock effects;
- stat modifier definitions;
- reward/power contribution;
- repeatability flag;
- optional branch lock or choice;
- UI description and effect preview.

### Research state machine

Locked → Available → Researching → Ready → Completed.

A research node cannot be researching twice. Research completion must be idempotent. If a research unlocks new buildings or army types, the unlock event must be applied only once.

### Small edge cases

- Two prerequisites finish on the same load frame.
- A research requirement was removed from a later content version.
- A completed research is loaded from an older save format.
- The player starts a research and then changes an equipment loadout.
- A technology changes the duration of other jobs.
- A technology unlocks troop tier while training queue is active.
- A research effect changes resource production after several hours offline.
- Research is completed by a speed-up that exactly equals remaining time.
- A queue is full and the UI still allows a start action.
- The UI displays rounded duration while the stored duration differs.
- A research cost is partially deducted before a crash.
- An effect applies to one troop type but is accidentally applied to all units.

### KingofLords research branches

First playable:
1. Economy;
2. Construction;
3. Military;
4. Defence;
5. Exploration.

Later:
6. Heroic Tactics;
7. Beast Bond;
8. Crafting;
9. Siege;
10. Relics.

Research should create meaningful choices. The early tree must not force a player to click every node in one linear line. Include at least some mutually beneficial specializations, while ensuring a new save cannot permanently brick progression.

## 10. Leader, talents, boosts, titles, VIP, and Might

### Leader identity

The reference Leader is not just a portrait. It is connected to:
- equipment loadout;
- talents;
- army command;
- deployment status;
- combat bonuses;
- capture/shelter status;
- player progression and title effects.

Some gear boosts require the Leader to be deployed for battle stats to apply. This condition must be explicit in KingofLords if we have any commander equipment.

### Talent tree

Community documentation describes separate Military and Economy talent sections, with points earned through player levels. It also documents saved talent sets and resets as later convenience features.

KingofLords should have:
- talent points earned from level milestones;
- a transparent tree with prerequisites;
- no negative unspent point values;
- refund/reset rules shown before confirmation;
- loadouts for Economy, Army, and Exploration;
- effect stacking with research and equipment clearly explained;
- tests for talent effects being applied once.

### Temporary boosts

The reference has temporary boosts for many categories, such as construction, research, training, gathering, travel, attack, defence, energy, shields and protection. KingofLords can have temporary consumable boosts, but each boost definition must declare:
- stat/category affected;
- magnitude;
- start and expiry timestamp;
- stacking group;
- whether duration extends, replaces, or stacks;
- whether it applies to jobs already started;
- whether it is consumed on action start or on activation;
- whether it can be paused;
- UI indicator and time remaining.

### Titles

Community documentation describes titles that may grant player-specific boosts, kingdom-wide labels, permissions or no functional effect. KingofLords should use original rank names and avoid recreating the Overlord/Emperor title hierarchy verbatim.

Use titles for:
- campaign milestones;
- local AI faction reputation;
- city prestige;
- temporary tournament reward;
- cosmetic honour.

A title should never grant a stat whose source is hidden from the player.

### Might / Power

Community documentation describes Might as an aggregate strength metric that can rise or fall with buildings, research, troops, traps, and hero progression. This is more useful than a static player level because losses can reduce power.

KingofLords decision:
- call it **Power** or **Renown**;
- calculate a breakdown from city, research, troops, hero roster, equipment and relics;
- do not award power twice for both an upgrade and its final unit if the source system says they are one progression path;
- loss of troops or destruction of defences can lower military power;
- building demolition can reduce city power;
- UI must show the category that changed.

### Power calculation invariants

- power must be reproducible from save data;
- no UI-only bonus can create hidden power;
- event rewards cannot add the same milestone twice;
- upgrading a tier must apply the new unit's power difference, not the full new value in addition to old value;
- if troops are healed from wounded state, power must not be awarded again;
- an equipment item being unequipped changes active combat stats but may not change collection power unless explicitly designed.

### VIP-like convenience

VIP is part of Lords Mobile's free-to-play progression and convenience layer. It is not necessary for our offline game. Replace it with Renown/Command rank earned through play. Do not add pay-to-win gates to an offline testing build.

---

# PART IV — MILITARY AND BATTLE SYSTEMS

## 11. Troop types, tiers, statistics, and training

### Reference troop families

The official store listing currently describes four troop types and six formations. The familiar four categories are:
- Infantry;
- Ranged;
- Cavalry;
- Siege.

### Roles and counter logic

The reference formation documentation describes a counter cycle among Infantry, Ranged and Cavalry. Siege is a specialized anti-fortification role rather than a universal counter.

For KingofLords, keep the triangle readable:
- Infantry pressures Cavalry;
- Cavalry pressures Ranged;
- Ranged pressures Infantry;
- Siege pressures walls, traps, gates, and static defence.

The game must explain when a counter is active. Counter bonuses should not be hidden behind a vague "strong against" label.

### Troop definition fields

- unit ID and localization key;
- family/type;
- tier;
- role;
- base HP;
- base attack;
- defence;
- range;
- movement speed;
- attack interval;
- target priority;
- resource cost;
- training duration;
- food upkeep;
- load/carry capacity;
- power contribution;
- training prerequisite;
- research unlock;
- animation set;
- sound/effect set;
- battle tags.

### Training system

A training order needs:
- troop type;
- tier;
- requested quantity;
- current training capacity;
- resource cost;
- duration;
- queue position;
- start/completion timestamp;
- cancel/refund policy.

Potential queue rules:
- one queue per barracks or one shared military queue;
- multiple barracks may add parallel training slots only if the UI communicates the resulting total capacity;
- training speed changes should affect new orders only unless a deliberate live rule exists;
- training count must not overflow integer or capacity types;
- a completed order must add troops exactly once.

### Tier progression

Use an original small tier ladder:
- T1: cheap, early militia;
- T2: trained professional unit;
- T3: veteran unit;
- T4: elite unit;
- T5: advanced late-game unit, deferred until balancing.

A higher tier must not make all lower tiers useless. Lower-tier units can remain valuable as cheap garrison, scouting/supply, or special formation buffers if the game rules support that.

### Troop inventory invariants

- troop count is an integer ≥ 0;
- deployed count cannot exceed owned count;
- training completion adds exactly the ordered quantity;
- casualties subtract exactly once;
- wounded troops are not simultaneously deployable;
- healing moves units from wounded to ready, never creates extra units;
- dismissing troops must show any refund (or no-refund) rule before confirmation;
- no capacity overflow silently drops trained units.

## 12. Formations and army lineups

### Reference detail

Community documentation lists six formations:
- Infantry Phalanx;
- Ranged Phalanx;
- Cavalry Phalanx;
- Infantry Wedge;
- Ranged Wedge;
- Cavalry Wedge.

The Infantry Phalanx is available earlier, while other lineups are unlocked through Army Leadership research. The Army Lineup screen includes a Drill option to test lineups.

The official Google Play listing confirms six troop formations in the current store description.

### Why this matters

Formations determine which units become the frontline and therefore which units are exposed first. This means army composition alone does not define the battle. Two identical armies can behave differently when the formation changes.

### KingofLords formation model

Each formation definition must contain:
- formation ID;
- required research;
- grid/slot layout;
- front rank;
- middle rank;
- back rank;
- allowed troop families per slot;
- targeting priority;
- protection rules;
- counter matchup modifiers;
- siege exposure;
- AI recommended usage;
- visual layout.

### Formation validation

- Every deployed squad must fit the formation capacity.
- No soldier may appear in more than one slot.
- The UI preview and simulation slot map must match exactly.
- If the player chooses a formation without its research, the action must fail gracefully.
- If the selected army has no unit in the front line, fallback behavior must be defined.
- Wedge and phalanx must have different tactical value, not just a different shape.
- Formations should be testable in a drill/sandbox without spending troops or resources.

### KingofLords recommendation

Ship three formations first:
1. Balanced Line;
2. Defensive Phalanx;
3. Breakthrough Wedge.

Add specialist formations only after unit counters are proven.

## 13. Army management, marches, army capacity, and presets

### Reference patterns

The game distinguishes army size from the number of simultaneous army deployments/marches. Research, Castle level, heroes, equipment, titles and special effects can affect army capacity or travel. The official FAQ notes that Army Limit increases at certain Castle levels.

### KingofLords distinction

Keep separate fields for:
- **March slots:** number of simultaneous expedition/army orders;
- **March capacity:** maximum units in one dispatched army;
- **Total army size:** total owned units across all locations;
- **Garrison capacity:** troops stationed in city;
- **Hospital capacity:** wounded troops;
- **Rally capacity:** coalition total;
- **Carry capacity:** resources one army can transport.

Never call all of these "Army Size" in the UI.

### Army presets

A preset stores:
- formation;
- troop family counts;
- selected heroes;
- companion selection;
- equipment profile;
- objective type;
- target assumptions.

Before sending a preset:
- validate every selected unit is available;
- truncate or warn if the current troop inventory is smaller;
- show the final composition;
- prevent accidental zero-unit deployment;
- do not silently replace unavailable units with random types.

## 14. Battle simulation core

### Architecture requirement

Combat calculation must be separate from visual animation. The renderer can run at 30 FPS or pause; the battle result must remain identical.

Use a deterministic battle input:
- battle seed;
- attacker snapshot;
- defender snapshot;
- troop count and stat snapshot;
- hero lineup and skill snapshot;
- formation;
- equipment/talent/research/boost snapshot;
- battlefield modifiers;
- combat ruleset version.

Use a deterministic event queue to process:
- start-of-battle effects;
- unit target selection;
- movement;
- attacks;
- ability cooldowns;
- status effects;
- death/wounded state;
- morale or retreat;
- victory condition;
- loot and casualty settlement.

### Battle phases

1. **Preparation:** validate participants, army size, formation, hero, equipment and target.
2. **Approach:** units move to their formation positions or front.
3. **Target selection:** units select targets according to range, priority, lane and threat.
4. **Engagement:** attacks resolve with speed, attack interval and defensive modifiers.
5. **Skill windows:** active abilities execute when energy/cooldown/conditions permit.
6. **Casualty resolution:** HP reaches zero; unit transitions to wounded, dead, retreating or protected.
7. **Morale/retreat:** only if the mode uses it.
8. **Victory/defeat:** objective determines end condition.
9. **Settlement:** casualties, loot, XP, quest progress, power and reports are written once.
10. **Replay:** the same seed/snapshot can recreate the same result.

### Combat fields

Each unit needs:
- current HP;
- max HP;
- attack type (physical/magical/siege);
- attack power;
- defence/resistance;
- range;
- attack interval;
- movement speed;
- current target;
- status effects;
- cooldowns;
- lane/rank;
- formation slot;
- unit state.

### Damage rules

Do not copy unknown Lords Mobile combat formulas. Create a documented KingofLords formula with:
- attacker base damage;
- attack-type modifier;
- target defence/resistance;
- formation counter;
- terrain;
- hero/companion effects;
- temporary buffs/debuffs;
- critical hit rule;
- minimum damage floor;
- damage variance from deterministic random seed.

Every modifier must declare whether it is:
- additive flat;
- additive percentage;
- multiplicative;
- conditional;
- temporary;
- mutually exclusive with another modifier.

### Combat edge cases

- Both armies die in the same simulation tick.
- No valid target remains.
- Siege cannot hit mobile units.
- Ranged unit is in melee range.
- Target moves out of range while projectile is in flight.
- A hero dies at the same time their ultimate becomes ready.
- A passive ability is evaluated twice.
- A unit is healed above max HP.
- A shield absorbs more damage than remaining shield amount.
- Battle is interrupted during save.
- Same battle replay produces a different outcome.
- Two status effects overwrite each other's expiry incorrectly.
- Zero attack speed causes infinite loops.
- Large army counts overflow a UI number.
- Visual animation misses an event that the simulation already processed.

## 15. Battle contexts — do not collapse them into one mode

| Reference mode | Unique objective/rule | KingofLords offline simulation |
|---|---|---|
| Castle attack | Defeat garrison and overcome wall/defence | AI fortress assault |
| Castle defence | Defend with garrison, wall, traps and leader | Scheduled AI raid |
| Resource tile attack | Contest a node or army | Node ambush / contested gathering |
| Gathering | Collect resources and return | Expedition timer |
| Scouting | Obtain target intelligence | Scout report with information tiers |
| Darknest | Rally against a fixed NPC army with special casualty/reward rules | Multi-wave NPC stronghold |
| Rally | Time window for allies to join before march | Council AI joins during countdown |
| Reinforcement | Send troops to another player's defence | AI ally garrison |
| Garrison | Station forces at another location | Assign guard squad to fort |
| Wonder/fort | Capture and hold a strategic location for a timer | Campaign capture objective |
| Guild Expedition | Guild vs Guild territory expansion | AI faction territory campaign |
| Arena/Colosseum | Five-hero battle ranking | Local hero league |
| Monster Hunt | Hero lineup attacks a monster | Timed/instant boss hunt, depending on selected design |

### Settlement modes must have separate policies

A battle can produce:
- wounded;
- dead;
- returned survivors;
- captured leader;
- resource loot;
- equipment material;
- power changes;
- report;
- event points.

Not every battle mode should use the same casualty percentage or loot rule. Darknest-like PvE, campaign fights, arena matches and actual siege must have different risk rules if their gameplay purpose differs.

---

# PART V — HEROES, FAMILIARS, EQUIPMENT, AND COLLECTION

## 16. Hero collection and progression

### Reference hero layers

The reference hero system contains:
- a roster/collection;
- class/primary attributes;
- level and EXP;
- grade/rarity;
- rank/promotion;
- medals and trophies;
- Hero Skills;
- Battle Skills;
- leadership type and troop command;
- deployment state;
- Hero Stage campaign;
- equipment/boost interactions in some contexts.

Community documentation distinguishes four Battle Skills from four Hero Skills for each hero. Battle Skills can include passive effects or deployed/leader-only effects. Hero Skills are used in the hero combat stage system, including a resource/MP-based ultimate.

The official Google Play description currently confirms a five-hero RPG-style campaign and Heroes acting as war generals.

### Hero definition data

Each original hero needs:
- unique hero ID;
- name and lore;
- role/class;
- rarity;
- base attributes;
- growth curves;
- current level and EXP;
- rank/grade;
- medal/fragment progression;
- skill list;
- ability descriptions;
- attack animations;
- hit reactions;
- death/downed animation;
- voice/sound profile;
- campaign availability;
- army command type, if any;
- portrait and sprite references.

### Hero progression tracks

Do not combine all progression into one upgrade button. Separate:
1. **Level:** raises base attributes through EXP.
2. **Grade/rarity:** increases growth ceiling and skill access.
3. **Rank/promotion:** uses trophies/materials and unlocks skills or command.
4. **Skill level:** improves one specific ability.
5. **Equipment:** adds build-specific stats.
6. **Bond/affinity:** optional later relationship progression.

Every track needs a clear source, cost, cap, and reward preview.

### Two combat contexts

**Hero Stage / tactical RPG battle**
- Heroes are individual units on a stage.
- They move, target, attack, heal, stun, disarm or cast skills.
- MP/energy may rise through combat.
- A player can manually trigger the ultimate if the design includes manual control.

**Army commander battle**
- Hero may provide command capacity or passive army bonuses.
- A hero's presence can be a condition for specific bonuses.
- The army simulator is still separate from the hero stage simulator.

Do not use the same combat stat formula blindly for both contexts.

### KingofLords hero team

First test roster:
- 5 original heroes;
- distinct roles (tank, physical damage, ranged, magic/control, support/healer);
- one active ultimate each;
- two passive or conditional traits each;
- clear counterplay and readable animations.

### Hero Stage reference details

Community and older official guides describe:
- Normal and Elite stage difficulties;
- up to five heroes per team;
- multiple waves per stage;
- stage entry costs using Hero Stamina;
- crowns/stars based on deaths or stage performance;
- Elite mode as a medal source;
- Challenge stages with special restrictions;
- Sweep after a stage is cleared, reducing repeated farming friction.

One older official guide describes three waves and a 90-second battle timer; treat this as a historical reference detail, not a guaranteed current universal rule.

### KingofLords campaign rules

Each stage definition:
- stage ID;
- chapter;
- difficulty;
- stamina cost;
- allowed/required team size;
- enemy groups by wave;
- stage timer;
- objective;
- reward table;
- first-clear reward;
- repeat reward;
- best medal/crown state;
- unlock rules.

Clear scoring should be explainable:
- victory;
- heroes surviving;
- time remaining;
- optional side objective.

Do not make three stars depend on hidden RNG.

### Hero edge cases

- Same hero cannot appear twice in one team unless clone rules explicitly allow it.
- A locked hero cannot be selected.
- A hero at max level cannot receive excess XP indefinitely.
- A rank upgrade must not erase skill levels.
- A dead hero cannot cast an ultimate after death.
- A stage reward cannot be claimed twice.
- Sweep cannot bypass a stage's first-clear requirement.
- A team size reduction must preserve formation validity.
- Hero skill cooldown must not reset unexpectedly on scene transitions.
- A replay must show the same target and ability sequence.
- Campaign difficulty must not modify player save attributes permanently.

## 17. Hero Arena / Colosseum

### Reference pattern

Community documentation describes a five-hero arena with separate offence and defence formations, automatic battles, opponent ranking, free entries, battle history, and periodic hero/constellation modifiers.

### KingofLords equivalent

Create a local Arena:
- AI opponent roster;
- offensive lineup;
- defensive lineup;
- local season rank;
- daily entry limit only if it creates useful pacing;
- battle report history;
- weekly tactical modifier that changes some hero classes or roles;
- no fake global leaderboard.

### Arena edge cases

- Player changes defence lineup during an active simulated attack.
- An arena season ends while the game is closed.
- An opponent becomes invalid after save migration.
- Rank rewards are claimed more than once.
- A battle report references an old hero definition.
- Player loses but the UI awards a win.
- AI enemy uses a hero not yet unlocked by the campaign.

---

## 18. Familiar / Companion system

### Reference pattern

Community sources describe Familiars as monsters that provide passive skills and active effects. Their progression has three stages:
- Hatchling;
- Adult;
- Elder.

The system uses:
- Monsterhold as the management hub;
- Spring to produce Anima;
- Mystic Spire to merge Pacts/Skillstones;
- Gym to train Familiars and assign heroes;
- Runes, Fragments, EXP items and Skillstones;
- Familiar research to unlock pact types and related features.

An older official FAQ gives the same four-building structure and the three familiar growth stages. It also describes the Gym as allowing heroes to train familiars, where hero assignment and grade influence training time/EXP.

### Familiar effect classes

- passive economic production;
- passive construction/research/training speed;
- passive army stats;
- support ability (instant resource/energy/time benefit);
- active battle talent;
- army trigger effect when casualty thresholds are reached;
- monster-hunt support.

### KingofLords Companion model

Each companion needs:
- ID and original creature design;
- rarity/role;
- growth stage;
- level and EXP;
- bond/runic progression;
- passive trait;
- active support skill;
- combat ability;
- cooldown;
- battle trigger;
- effect category;
- allowed slots;
- unlock method;
- visual size/animation stage.

### Small detail checklist

- Familiar/companion level must not exceed account level if that cap is part of the design.
- A skill may be locked until a growth stage.
- Some active skills may require a catalyst or skillstone; do not introduce this unless its use is clear.
- Duplicate familiar rewards should convert into a defined resource.
- Fragment and rune conversion must have no loss beyond the documented recipe.
- Training slot count must not exceed building capacity.
- A training assignment must lock the familiar/hero pair to that job if required.
- Skill cooldown is saved correctly across app closure.
- Triggered battle talents activate once per condition, not every frame.
- A support effect that completes a job cannot complete it twice.
- A companion's passive stat is not active if it is not equipped/assigned, if the design requires assignment.

### KingofLords decision

Start with 3 companions:
- one economy specialist;
- one exploration specialist;
- one battle specialist.

Do not create an Anima-like resource until the companion system has a reason to use it.

---

## 19. Equipment, gear, crafting, jewels, and sigils

### Reference equipment pattern

Community and official IGG guide material describes equipment worn by the Leader to provide boosts. The six broad equipment categories are:
- helmet;
- armour;
- legs;
- main-hand;
- off-hand;
- accessories.

A fully expanded equipment system can have more than six physical slots because the accessory category can occupy multiple slots. Workshop progression can unlock more slots.

Gear grade progression is commonly documented from Common through Uncommon, Rare, Epic, Legendary and Mythic, with Tempered progression for some later equipment. Materials are obtained from resource gathering, chests, and monster hunting. Quick Swap allows players to change between loadouts such as construction, research, gathering and battle.

Some battle stats depend on the Leader being deployed. This conditional requirement matters.

### KingofLords equipment categories

Original item roles:
- weapon;
- helmet;
- chest armour;
- boots;
- shield/off-hand;
- accessory slots.

Original loadout presets:
- Builder;
- Scholar;
- Quartermaster;
- Monster Hunter;
- Infantry Commander;
- Ranged Commander;
- Cavalry Commander;
- Siege Engineer.

### Equipment data

- item ID;
- type and allowed slots;
- rarity/grade;
- level requirement;
- base stats;
- stat modifiers;
- craft recipe;
- material cost;
- craft duration;
- upgrade rules;
- set ID;
- socket count;
- icon/model;
- source/loot table;
- binding/equip rules.

### Crafting edge cases

- A material cannot be consumed twice by repeated clicks.
- Item creation must be transactional.
- A recipe must validate quantity and grade.
- A crafted item must not be silently replaced by a weaker item.
- Equipping one item in two slots must be impossible unless explicitly allowed.
- Quick Swap must not equip an item already locked in a conflicting slot.
- If a preset references an item that has been dismantled, the preset must report the missing item and offer a safe fallback.
- An item that requires Leader deployment must not show an active battle bonus when Leader is not deployed.
- Repeated accessories must each consume the right number of materials.
- Set bonuses activate only when exact requirements are met.
- A set bonus should recalculate after equipment changes.

### Jewels

Official IGG material describes jewels as equipment modifiers. It documents five grades, fusion/downgrade relationships, socket limits, and a constraint against inserting the same Jewel more than once into a single item. The page is older, so treat exact slot counts and grades as reference behavior, not current final truth.

KingofLords jewel design:
- 4-piece fusion from the same type/grade to a higher grade;
- downgrade only if the game explicitly allows it;
- one jewel type per item unless a special socket permits duplicates;
- separate jewel sockets from sigil sockets;
- clear removal/refund policy;
- preview total item stats before applying.

### Sigils / runes

Treat sigils as a separate high-level socket system, not simply another Jewel icon. If included:
- each sigil has a slot type;
- a gear piece must support that slot;
- duplicate restrictions are explicit;
- effects must have stacking groups;
- removal costs and replacement behavior are visible.

### Equipment balance rule

No one item should be simultaneously optimal for construction, research, gathering, monster hunt and battle. Specialization makes quick-swap decisions meaningful.

---

## 20. Artifact / Relic collection

### Reference pattern

The Artifact Hall provides account-wide stat bonuses and Might. Community documentation describes Artifact Coins, Shards, rarity grades, records for level upgrades, brushes for star enhancement, duplicate shard conversion and a separate blessing step. A current third-party catalogue reports a client snapshot dated 18 October 2026 with 244 artifact records, but that is a catalogue snapshot, not proof every record is currently obtainable.

### KingofLords decision

Use an original Relic Archive:
- relics are earned from campaign, exploration, bosses and achievements;
- each relic has a fixed identity and a small set of meaningful bonuses;
- levels and enhancement are separate only when the difference is useful;
- duplicates convert through a clear formula;
- set bonuses are shown before activation;
- no random paid chest or paid loot box in the testing build.

### Relic edge cases

- Duplicate relic acquisition must not create an invisible item.
- A set bonus must deactivate if a required relic is removed, if equipment-style activation is used.
- A passive account-wide bonus must not be applied twice.
- A relic upgrade must be saved atomically.
- A level-up cannot exceed its cap.
- A balance patch must not cause a save to show a negative relic level.
- UI must distinguish owned, unlocked, equipped and active relics.

---

# PART VI — MONSTERS, WORLD MAP, QUESTS, AND EVENTS

## 21. Monster hunting

### Reference behavior

Official IGG hunting guides describe monster hunt as a system tied to hero lineups, equipment, energy, and monster-specific strengths/weaknesses. The official guide emphasizes that Leader equipment needs to be equipped for certain hunting bonuses to apply. Community sources describe energy cost/regen, consecutive hunt damage increase, monster levels, and different loot grades.

### System inputs

- monster ID;
- monster level;
- remaining HP;
- physical/magic resistance;
- weakness type;
- attack pattern;
- energy cost;
- hunter lineup (one to five heroes);
- hunt bonus snapshot;
- previous consecutive hits;
- time/attempt state;
- loot table.

### Hunt loop

1. Player selects a monster.
2. Monster manual shows type and relevant counter/weakness.
3. Player selects hero lineup.
4. Game previews energy cost and estimated result.
5. Energy is consumed once.
6. Battle simulation is run.
7. Monster HP/durability is updated or the encounter ends.
8. Rewards are granted through a unique result ID.
9. Report/replay is created.
10. Monster may drop material, gear component, resource, chest, or event token.

### Important details

- Monster species can resist physical or magical damage differently.
- A lineup that works against one monster may be poor against another.
- Consecutive hunts may create a ramping damage bonus in the reference. If adapted, make the ramp visible and reset conditions explicit.
- Monster hunt travel time and battle time are separate concepts if the UI shows map travel.
- One-hit event monsters may use a different spawn or reward rule than standard monsters.
- Monster HP can be shared across guild players in the online reference; offline version should not pretend real players are contributing.
- Monster hunt energy must not be spent if the target is no longer valid.
- A monster kill should emit a single reward transaction.
- Loot drop tables must be seeded and logged for replay/debug.
- A monster's weakness UI must be based on the actual combat data, not manually typed marketing text.

### KingofLords monster roster

Create original monsters with:
- biome;
- element/defence type;
- resistance;
- weakness;
- attack style;
- stage/level;
- phase thresholds;
- reward table;
- animation;
- sound;
- spawn rules.

No Lords Mobile monster art, names, or exact boss designs should be reused.

## 22. Kingdom Map and world simulation

### Reference world map

Community documentation lists:
- terrain;
- castles;
- Darknests;
- monsters;
- resource tiles;
- Wonders;
- troops/army markers;
- bookmarks and adventure-log locations;
- kingdom overview and resource charts.

The map is an information surface, not just scenery. It presents targets, risk, region type and travel decisions.

### KingofLords world layers

- map grid or region graph;
- terrain/biome layer;
- city/settlement layer;
- resource-node layer;
- monster/lair layer;
- NPC camp/fort layer;
- route/travel layer;
- quest/objective layer;
- fog-of-war/knowledge layer.

### Map object fields

- object ID;
- object type;
- tile coordinate;
- biome;
- level;
- owner/faction;
- current HP/stock;
- respawn timestamp;
- interaction rules;
- visibility state;
- encounter table.

### Scouting

Scouting can reveal information in tiers:
- unknown;
- visible location/type;
- approximate strength;
- exact composition/defence;
- hidden modifier or trap data.

Information progression should be earned through scouting technology, commander skills or exploration. Do not reveal hidden stats automatically if scouting is supposed to be a meaningful action.

### World movement

Travel time should depend on:
- distance;
- terrain;
- unit speed;
- road/route quality;
- weather or temporary modifiers;
- burden/carrying capacity;
- selected army type.

The route preview must show estimated travel time before dispatch. Travel modifiers are snapshotted when the march begins unless there is an explicit live-update rule.

### Region progression

For offline testing:
- 3 initial biomes;
- additional biome unlock through chapter progress;
- AI faction territories;
- resource node availability;
- elite monster lairs;
- fortress campaign goals.

### Map edge cases

- two objects occupy the same tile;
- object disappears during a march;
- player scrolls/zooms while a marker is selected;
- a returning army crosses a map boundary;
- a region is unlocked after a save migration;
- fog-of-war hides a known bookmark;
- a node is depleted and respawned at a new coordinate;
- path calculation fails around impassable terrain;
- the UI displays a coordinate but selects a different object;
- a world object has no owning faction;
- AI faction is defeated while a player march is travelling to it.

## 23. Darknest-like NPC strongholds

### Reference pattern

Community documentation describes Darknests as NPC castles with levels, countdown/lifetime, essence rewards, rally windows, scouting, and special casualty rules. A Darknest rally is different from attacking a real player: it does not trigger the same shield/Battle Fury behavior, and failed attempts reset the NPC encounter state.

### KingofLords equivalent

Create **Ancient Strongholds**:
- fixed difficulty;
- visible commander and threat rating;
- optional scout action;
- timed council rally;
- one or more battle waves;
- unique loot/essence material;
- retry after failure;
- AI ally join window;
- special low-casualty PvE rules if intended.

### Stronghold edge cases

- Rally window expires with zero allies.
- Only the player is present and AI support is disabled.
- Stronghold is already defeated.
- The player launches two attacks at the same time.
- Failure incorrectly consumes all army units.
- A report rewards loot after a failed attack.
- A scout action triggers a real battle state.
- A stronghold respawns before the previous report is saved.

---

## 24. Quest systems

### Reference quest classes

Community documentation describes:
- Turf Quests, which award progress from completed projects/actions;
- Admin Quests, with periodic list refresh and grade levels;
- Guild Quests, with periodic refresh, grade levels and guild-related rewards;
- Daily Quests, which provide activity points toward reward chests;
- chapter/tutorial objectives;
- event-specific objectives.

### Quest data model

- quest ID;
- source/category;
- objective type;
- target value;
- current progress;
- start/end time;
- refresh group;
- reward table;
- grade;
- claim state;
- expiry state;
- repeatability;
- unlock conditions.

### Quest event model

Gameplay systems emit domain events:
- BuildingStarted;
- BuildingCompleted;
- ResearchCompleted;
- TroopsTrained;
- EnemyDefeated;
- MonsterHunted;
- ResourcesGathered;
- HeroStageCleared;
- EquipmentCrafted;
- RegionUnlocked.

Quest listeners consume these events. The UI must never award a reward by merely rendering a completed quest.

### Quest edge cases

- A progress event is delivered twice.
- One action should count toward two quest objectives.
- A quest expires at exactly the same time as a progress event.
- A completed but unclaimed quest is refreshed out of the list.
- The player completes an action before a quest is unlocked.
- A quest target changes after a balance patch.
- Reward is claimed twice after reload.
- Progress overflows the target and must clamp or preserve surplus according to defined rule.
- A quest panel is open when its data refreshes.
- A save is loaded in another time zone.

### KingofLords decision

Create:
- chapter quests;
- Town/Administration quests;
- daily activity track;
- weekly activity track;
- achievements;
- campaign missions;
- event missions.

Daily and weekly tasks should have a catch-up mechanism. They should not create pressure to launch the game every day simply to avoid losing progress in a testing build.

## 25. Event / live-ops systems

### Reference event categories

Community event catalogues divide events into:
- Turf / individual events;
- Guild events;
- Kingdom events;
- Monster events;
- Wonder battle events.

Examples documented in community listings include Solo Event, Hell Event, 24h Challenge, Guild Fest, Guild Expedition, Guild Showdown, Dragon Arena, Chaos Arena, Kingdom Clash, Lords Cup, Monster events, Battle Royal, Feudal War, War for the Chalice and War of Wonders.

Community documentation has described Solo Event with multiple phases and short recurring windows, and Hell Event with a shorter challenge cycle. The schedule can change, so KingofLords must not hard-code copied real-world cycle times.

A third-party event calendar notes a recurring master cycle and warns that IGG can change dates. This is a useful warning: content schedules belong in data, not in core gameplay logic.

### Event system requirements

- event definition ID;
- event type;
- schedule rule;
- start/end timestamp;
- registration period;
- eligibility;
- objectives;
- score rules;
- milestones;
- reward table;
- claim state;
- ranking mode;
- tie-breaker;
- event history;
- version.

### Event structure

A typical event may have:
1. announcement;
2. preparation/registration;
3. active phase;
4. milestone scoring;
5. end;
6. result settlement;
7. reward claim window;
8. archive.

Not every event requires all phases.

### KingofLords event equivalents

- Solo Challenge: construction, research, training or exploration score;
- Hero Trial: campaign progression challenge;
- Monster Season: hunt a sequence of beasts;
- Kingdom Campaign: AI faction objective;
- Council Expedition: AI council contribution;
- Relic Hunt: collect target materials;
- Arena Season: local ranking;
- Festival Week: combined objectives across systems.

### Event edge cases

- Player starts an event action before event start and finishes after event start.
- Player completes the objective at exactly end timestamp.
- Event schedule changes while offline.
- Reward table changes after completion but before claim.
- Player claims after event expiry.
- Two events request the same unique resource.
- A quest and event both count the same action.
- Player's clock changes.
- Event is disabled by a content update but save contains active progress.
- Ranking tie-breaker is undefined.
- Event reward causes resource storage overflow.

### KingofLords rule

Treat event schedules as local simulated content. Use a catch-up policy so the player can still complete the intended progression after missing a day. Never claim the local ranking is a global ranking.

## 26. Login gifts, daily resets, and activity calendars

An older official FAQ describes Login Gifts as a multi-day cycle, with a 30-day cycle and rewards for 21 login days, different rewards by Castle level, and a personal reset time. This demonstrates that reset time, account age and progress gates are separate concepts.

### KingofLords decision

- Local daily reset should use a documented local-day boundary.
- Weekly reset should be a separate schedule.
- Daily reward progress must not reset when the application updates.
- Missed rewards should either be recoverable or intentionally expire with clear warning.
- Reward eligibility should not depend on an internet account in offline mode.
- Do not use login streak penalties in the first test version.

---

# PART VII — GUILD, SOCIAL MECHANICS, AND PROTECTION

## 27. Guild systems and AI council replacement

### Reference guild features

Community documentation describes:
- guild membership and ranks;
- member list and permissions;
- chat and diplomacy board;
- guild gifts;
- guild quests;
- guild help;
- resource supply;
- reinforcement;
- garrison;
- rallies;
- guild shop/currency;
- guild events and expeditions.

### Guild help: small but important mechanic

Community documentation describes a help action that reduces construction or research time. It reports 1% time reduction per help with a minimum reduction and a level-dependent cap. This is one of the mechanisms that makes social participation directly improve personal progression.

### Guild gifts: small but important mechanic

Community documentation describes gifts generated by guild activity/monster hunts, an expiry window, a gift level, unopened gift limits, and shared rewards. This creates a social feedback loop beyond chat.

### Guild permission model

A real guild uses ranks to gate operations such as:
- invite;
- approve applications;
- promote/demote members;
- remove members;
- edit announcement;
- edit public board;
- manage guild settings;
- manage diplomacy messages;
- transfer leadership;
- disband guild.

KingofLords offline does not need player moderation, but its AI council still needs roles and clear permissions if council actions are simulated.

### KingofLords Royal Council

Create a council of AI companions:
- Marshal: military planning and rally;
- Steward: economy and resource requests;
- Scholar: research aid;
- Scoutmaster: map intelligence;
- Warden: defensive preparation;
- Envoy: trade and diplomacy.

Council support can:
- reduce a timer by a small capped amount;
- provide a one-time resource supply;
- join an AI rally;
- unlock a map hint;
- add a quest objective;
- provide a limited defensive squad.

### AI council rules

- Council member availability should be based on a visible state.
- One council member cannot help with two simultaneous jobs unless the design says it can.
- Help reduces remaining duration once.
- AI participation should be deterministic for the same save/seed.
- Support must not create a duplicate unit or duplicate reward.
- The player must know why an AI ally declined or could not join.
- Council contributions should not make every battle automatically winnable.

### Guild features that must wait for multiplayer

- live chat;
- friend system;
- invitations;
- real player roster;
- asynchronous account mail;
- real reinforcement and garrison;
- multi-player rally;
- guild diplomacy;
- global leaderboards;
- moderation/reporting;
- live cross-guild events.

## 28. Rally and coalition mechanics

### Reference pattern

Community documentation describes a rally period with a selected countdown, allied players joining before departure, a coalition army, a cap on participants, and a rally captain controlling the army after dispatch. Once the army leaves, participants may not be able to recall their contribution.

### KingofLords AI rally

- player selects an objective;
- sets a rally wait time;
- chooses a base army;
- AI council members accept or decline;
- each AI contribution is locked;
- timer closes;
- final combined force is validated;
- army departs;
- battle resolves;
- report and returns are settled.

### Rally edge cases

- An AI ally accepts but its army is already deployed.
- The player changes the base army during countdown.
- The rally is cancelled.
- The target disappears before departure.
- The player lacks sufficient command capacity after allies join.
- An ally's unit count becomes invalid after a migration.
- Battle fails but reward still triggers.
- Rally report lists duplicate units.
- The same contribution is included twice.

## 29. Shields, Battle Fury, Shelter, and war posture

### Reference behavior

Community documentation describes:
- Shield protection from scouting/attacks;
- Shelter protecting the Leader and a march for a chosen period;
- Battle Fury activating after certain military actions;
- Battle Fury preventing shield use and Kingdom migration while active;
- some PvE targets such as Darknests being exempt from the same shield/Fury behavior.

This interaction is important: protection is not just one boolean. It is a state machine with action restrictions.

### KingofLords decision

For offline mode:
- use **Guard Stance** to prepare for a known AI raid;
- use **Shelter** to remove a limited troop/commander group from the targetable pool for a time;
- use **Scout Warning** to reveal incoming AI force;
- use a temporary **War Exhaustion** or deployment lock after attacking if it creates strategic counterplay.

Do not recreate online Shield timers or Battle Fury as empty copies without real human opponents.

### Protection state machine

Safe → Preparing → Protected → Expiring → Vulnerable.

Rules:
- state has an explicit expiry timestamp;
- protection prevents only explicitly listed actions;
- an attack launched before protection activates must have a defined resolution;
- attacking while protected must be rejected or trigger a clearly described break;
- a protection effect cannot be applied twice;
- expiration is processed on load and during active play;
- notifications must not claim protection remains active after its expiry.

---

# PART VIII — ADVANCED PROGRESSION AND SIDE MODES

## 30. Cargo Ship / Merchant Caravan

Community documentation describes rotating offers with trade costs, a refresh period, and the ability to lock an offer that the player does not want removed at the next refresh.

### KingofLords version

- 3–5 rotating offers;
- each offer exchanges a clear resource bundle for another item;
- offer has an expiry timestamp;
- optional lock token preserves it for the next refresh;
- trade cost scales with progression;
- no purchase prompt;
- no negative resource transaction;
- market odds and values shown before confirmation.

## 31. Treasure Trove / long-term investment

Community documentation describes a long-term Gem deposit with fixed durations and interest. This is a progression sink that rewards patience.

### KingofLords version

Use Royal Reserve contracts only if the game economy needs a long-term resource sink:
- fixed principal;
- maturity timestamp;
- explicit yield;
- no hidden compound formula;
- one active contract per slot;
- early withdrawal rule disclosed;
- reward claim idempotent.

Do not simulate real-money interest or financial returns.

## 32. Prison and Altar-like systems

Community documentation describes capturing enemy leaders, waiting for an execution timer, and receiving time-limited army boosts through the Altar. These are highly PvP-specific features.

### KingofLords adaptation

- only capture named AI commanders in a campaign mission;
- no player account/civilian harm theme is required;
- reward is an original oath/seal token;
- timed war blessing is activated through a shrine;
- no copied title, execution flow, art or text;
- all temporary bonuses have clear expiry and stacking.

## 33. Sanctuary, Infirmary, and casualty recovery

Community documentation describes different wounded/casualty outcomes depending on whether troops are defending on Turf, attacking outside Turf, or fighting with special protection. This means troop death is context-dependent.

### KingofLords casualty classes

- Ready: available for deployment.
- Deployed: currently in a march/battle.
- Wounded: cannot deploy until healed.
- Missing: optional only for specific campaign narrative.
- Dead: permanently removed.
- Protected: stored in shelter or safe reserve.

Define a casualty policy per mode:
- campaign hero stages;
- field battle;
- fortress assault;
- defence;
- monster hunt;
- arena;
- training simulation.

Never apply a single global wounded percentage to every mode.

---

# PART IX — UI, FEEDBACK, ANIMATION, AND SMALL DETAILS

## 34. Interface and interaction audit

A strategy game has many data-heavy panels. UI mistakes can be as damaging as battle bugs.

### Global status bar

Must show:
- resource values;
- resource caps;
- production/consumption rate where useful;
- player power;
- player level;
- notifications;
- active boosts;
- current queue timers.

### Building panel

Must show:
- building name and level;
- purpose;
- current output/capacity;
- next level output/capacity;
- build cost;
- duration;
- prerequisites;
- boost sources;
- Upgrade button state;
- current job/remaining time.

### Research panel

Must show:
- tree and branch;
- node prerequisites;
- current/next level;
- cost;
- time;
- exact benefit;
- affected systems;
- locked reason;
- active queue status.

### Army dispatch panel

Must show:
- available troop count;
- selected count;
- march capacity;
- carry capacity;
- formation;
- hero/commander;
- travel time;
- target;
- risk estimate;
- return time estimate.

### Battle report

Must show:
- attacker/defender;
- objective;
- formation;
- hero/commander;
- initial army count;
- wounded/dead/survivors;
- damage dealt/taken;
- skills used;
- loot;
- rewards;
- timeline or replay;
- result ID/date.

### Inventory

Must show:
- category filters;
- quantity;
- rarity;
- source;
- use/equip/craft action;
- locked items;
- item expiry if applicable;
- conversion preview;
- duplicate stack behavior.

### Timers and notification

Every timer needs:
- start;
- finish;
- remaining duration;
- source action;
- destination object;
- claim/settle state;
- notification state.

A timer must not show different remaining durations on the building card and the global queue.

### Animation and feedback

Animations communicate state:
- workers move around active construction;
- building smoke/flags/water/particles show ambient activity;
- production building animation can stop or change when storage is full;
- idle characters should not all play at once;
- marching troops move across map paths;
- battle formations visibly occupy the right rows;
- ability telegraphs appear before impact;
- damage/healing/status changes use consistent visual language;
- victory/defeat feedback includes report and reward summary.

Animation must never be the source of truth for a timer, resource amount or battle outcome.

## 35. Art/animation budget for 4 GB RAM target

### Required optimization rules

- atlas/sprite-sheet animation rather than loading hundreds of individual large images;
- reuse animation frames for low-priority NPCs;
- cull off-screen units;
- reduce decorative particle counts;
- use fixed or bounded update frequency for distant entities;
- animate only visible/relevant city objects;
- do not simulate every citizen every frame;
- use deterministic low-cost idle movement;
- cap simultaneous sounds;
- stream large map regions if necessary;
- avoid loading all hero/monster assets at startup;
- keep UI textures appropriately sized;
- provide low-effects mode;
- target 30 FPS first, not 60 FPS as a non-negotiable requirement.

### Performance telemetry

Record:
- RAM use;
- CPU use;
- frame time p50/p95;
- active sprites;
- active animation frames;
- draw calls if available;
- map objects visible;
- save/load duration;
- battle simulation duration;
- time to first interactive frame.

The target device has 4 GB RAM. A game that runs well on the development environment is not proof it runs well on that machine.

---

# PART X — OFFLINE SIMULATION, SAVE SAFETY, AND AUTO-UPDATES

## 36. Timestamp-based offline world simulation

KingofLords is offline-first during testing. It does not need a constantly running server to complete construction, research, training or travel.

### Every timed job stores

- job ID;
- job type;
- target ID;
- start timestamp;
- completion timestamp;
- paid costs;
- ruleset version;
- status;
- one-time settlement flag.

### Offline settlement order

On application start:
1. open save;
2. validate schema;
3. create a pre-migration backup;
4. migrate schema if needed;
5. validate invariants;
6. read previous simulation timestamp;
7. compare with current time;
8. handle time rollback or unusually large jumps;
9. settle expired jobs;
10. settle production and consumption;
11. settle returning expeditions;
12. update AI schedules;
13. settle event/quest progress;
14. emit reports and notifications;
15. write save atomically;
16. render the world from the settled state.

The order must be deterministic. For example, if an expedition returns at the same timestamp a new event ends, the rules must say whether its reward counts toward the event.

### Offline clock policy

The local clock can be changed by the player. For a single-player test build, this is a known limitation, not a catastrophic security issue.

Recommended defenses:
- store last observed time;
- detect time moving backwards;
- apply a defined maximum catch-up interval;
- do not award more than one completion/reward per job ID;
- mark all simulation jobs with their ruleset version;
- do not allow duplicate settlement if the app crashes.

If future multiplayer is added, competitive timers must become server-authoritative. A client clock is not a trusted source of truth.

## 37. Save format and data migrations

### Save architecture

Use a versioned, transactional local save. Keep save files outside the game installation directory so game updates do not overwrite them.

Separate:
- player profile;
- city/buildings;
- resources;
- jobs/queues;
- research;
- troops;
- armies/marches;
- heroes;
- companions;
- equipment/inventory;
- world map;
- AI factions;
- quests/events;
- reports;
- settings.

### Save invariants

- save version is explicit;
- all IDs are unique;
- all references resolve;
- counts are non-negative integers;
- no object belongs to two exclusive states;
- storage values do not exceed capacity;
- timers have valid timestamps;
- rewards have unique claim IDs;
- active job target exists;
- save writes are atomic;
- previous save backup is retained;
- corrupt save never overwrites the last known-good backup.

### Migration requirements

For every version migration:
- source version;
- destination version;
- field additions/defaults;
- removed/renamed fields;
- data transformations;
- compatibility check;
- rollback strategy;
- migration test fixture.

Never delete the old save before the new save is validated.

## 38. Auto-updater and game content compatibility

The user wants automatic updates instead of reinstalling every build. This means the updater must be treated as a separate product component.

### Update requirements

- manifest includes version, platform, architecture, package size, hash/signature and minimum compatible save version;
- update files are downloaded to a staging directory;
- integrity is checked before installation;
- the game closes cleanly before binary replacement;
- installation is atomic or recoverable;
- previous package remains available for rollback;
- save directory is never part of the binary replacement;
- failed update starts the previous build;
- launcher does not run two game instances accidentally;
- release notes show relevant changes;
- the updater can skip a broken optional build only under a declared policy.

### Content compatibility

A patch may modify:
- building definitions;
- troop stats;
- hero skills;
- research effects;
- event definitions;
- item data;
- map content;
- save schema.

A save migration must not silently delete items, troops or buildings just because a definition ID changed. IDs should remain stable; display names can change through localization.

---

# PART XI — BALANCE, EXPLOITS, AND QUALITY GATES

## 39. Economy balance

The game needs resource sinks that keep choices meaningful:
- construction;
- research;
- recruitment;
- equipment;
- healing;
- travel/exploration;
- companion growth;
- relic progression.

Audit each resource over time:
- production per minute/hour/day;
- average action cost;
- required stock for next milestone;
- maximum storage;
- expected overflow;
- bottleneck frequency;
- recovery time.

Do not create a resource that is permanently overflowing or never used.

## 40. Timer balance

Long timers are a core genre pattern, but they can make an offline single-player game feel like a waiting room.

KingofLords should use:
- short tutorial timers;
- moderate early progression;
- meaningful mid-game choices;
- long timers only where the player can do other valuable activities;
- optional parallel content so one blocked queue does not stop all gameplay.

Never require the player to wait on one timer with no active objective or alternative activity.

## 41. Combat balance

Track:
- win rate by formation matchup;
- casualty rate;
- time to kill;
- role pick rate;
- troop family usage;
- hero ability contribution;
- resource cost per battle;
- reward value per encounter;
- player power difference;
- AI difficulty.

A counter must help but not guarantee a win. Composition and tech should still matter.

## 42. AI faction behavior

AI rivals must use the same underlying rules as the player as much as practical:
- resource production;
- building growth;
- army composition;
- research;
- defence;
- map decisions;
- event participation;
- travel;
- recovery.

If the AI receives hidden resources or instant upgrades, this must be a deliberate difficulty modifier, not an invisible exception.

### AI state model

Idle → Developing → Gathering → Patrolling → PreparingRaid → Marching → Attacking → Recovering → Idle.

AI decisions need cooldowns and priority so the faction does not oscillate every tick.

### AI fairness tests

- AI cannot attack with the same unit in two marches.
- AI cannot spend resources it does not possess unless difficulty data says so.
- AI cannot complete a job before its own timestamp unless a declared bonus applies.
- AI doesn't attack a stronger player with no strategic reason.
- AI can recover after defeat.
- AI can be defeated permanently or return based on a defined campaign rule.
- AI target selection is deterministic for a given seed and state.

## 43. Exploit and corruption checklist

- duplicate reward claim;
- negative resource through cancellation;
- double troop deployment;
- duplicate army state;
- job completion processed twice;
- battle result duplicated after crash;
- clock moved forward/back;
- save file truncated;
- item stack overflow;
- integer overflow on production;
- negative cooldown;
- missing hero reference;
- invalid equipment slot;
- formation with impossible unit;
- event end/claim race;
- duplicate quest progress;
- failed update overwrites save;
- version rollback with newer save;
- content update removes referenced ID;
- autosave occurs in middle of multi-step transaction.

---

# PART XII — ACCEPTANCE / REGRESSION TEST MATRIX

This section is intentionally more detailed than the feature list. Every implemented subsystem must have passing tests before it is considered complete.

## 44. City and buildings

- [ ] New save creates required fixed buildings.
- [ ] Building placement cannot overlap.
- [ ] Fixed buildings cannot move.
- [ ] Permanent buildings cannot be demolished.
- [ ] Locked buildings show the correct prerequisite.
- [ ] Upgrade preview shows cost, duration, and benefits.
- [ ] Insufficient resources blocks upgrade without deduction.
- [ ] Rapid double-click starts only one upgrade.
- [ ] Resource deduction and job creation are atomic.
- [ ] Job completion upgrades exactly one level.
- [ ] Reload after completion does not grant duplicate power or reward.
- [ ] Building art level matches data level.
- [ ] Building selection and tooltip point to the same instance.
- [ ] Building panel closes without leaving invisible click blockers.
- [ ] Building level cap is enforced.
- [ ] A dependency change does not invalidate a completed building.
- [ ] Migration preserves building instance IDs.

## 45. Production and storage

- [ ] Producer outputs at its configured hourly rate.
- [ ] Production stops at capacity.
- [ ] Storage upgrade updates capacity immediately.
- [ ] Production settlement uses elapsed time, not one event per second.
- [ ] Full storage does not overflow silently.
- [ ] Multiple producer buildings aggregate correctly.
- [ ] Food upkeep is applied according to the declared policy.
- [ ] Food-negative behavior is consistent.
- [ ] Resource packs do not count as live resources until opened.
- [ ] Vault-protected resource is separated from exposed stock.
- [ ] Storage UI shows current/cap values.
- [ ] Offline production is settled once.
- [ ] Large offline intervals follow the catch-up cap.
- [ ] Clock rollback does not produce negative output.

## 46. Construction and research

- [ ] Construction prerequisite validation works.
- [ ] Research prerequisite validation works.
- [ ] Cost is deducted exactly once.
- [ ] Duration modifiers apply only to their declared category.
- [ ] Bonus stacking uses documented stacking group.
- [ ] Speed-up cannot make time negative.
- [ ] A finished job is settled exactly once.
- [ ] UI timer and stored timer agree.
- [ ] Changing loadout follows the declared snapshot rule.
- [ ] Research effect changes the intended target statistic only.
- [ ] Unlock event is emitted once.
- [ ] Queue cannot exceed the configured slot count.
- [ ] Cancel/refund policy is consistent.
- [ ] A balance patch does not retroactively corrupt active jobs.

## 47. Troops and armies

- [ ] Training cost matches the requested quantity.
- [ ] Training capacity is enforced.
- [ ] Training completion adds exact count.
- [ ] Training order cannot be duplicated by repeated clicks.
- [ ] A deployed unit is removed from available count.
- [ ] A returning unit is restored exactly once.
- [ ] A wounded unit cannot deploy.
- [ ] Healing restores only the wounded count.
- [ ] A dead unit is removed permanently.
- [ ] Formation selection validates research unlock.
- [ ] Composition cannot exceed march capacity.
- [ ] Carry capacity is calculated independently.
- [ ] March slots and army capacity are not conflated.
- [ ] One unit cannot be assigned to two armies.
- [ ] Army preset handles missing units safely.

## 48. Battle simulation

- [ ] Same seed and same snapshot produce identical battle result.
- [ ] Formation changes the front line.
- [ ] Counter matchup applies once.
- [ ] Siege damage applies to intended fortification targets.
- [ ] Unit target selection never returns invalid target.
- [ ] Cooldown cannot go below zero.
- [ ] Unit cannot act after death.
- [ ] Healing cannot exceed max HP.
- [ ] Status effect expiry is deterministic.
- [ ] Battle ends when objective is met.
- [ ] Simultaneous defeat follows explicit tie rule.
- [ ] Casualty settlement is mode-specific.
- [ ] Report totals reconcile with input/output troop states.
- [ ] Loot is granted only once.
- [ ] Replay reproduces result.
- [ ] Animation speed does not change battle outcome.

## 49. Heroes and campaign

- [ ] Locked hero cannot be selected.
- [ ] Duplicate hero selection is blocked.
- [ ] Hero level cap is enforced.
- [ ] Rank promotion preserves existing skills.
- [ ] Skill cost and cooldown are validated.
- [ ] Ultimate cannot be used without enough energy.
- [ ] Dead hero cannot cast.
- [ ] Campaign wave transition is correct.
- [ ] Time limit is enforced.
- [ ] Stage clear state is saved.
- [ ] Reward is granted exactly once.
- [ ] Sweep requires the defined prior clear.
- [ ] Arena uses separate attack and defence lineups.
- [ ] Arena season reward is not duplicated.

## 50. Companion, gear, jewel, and relic

- [ ] Companion growth stage prerequisites are enforced.
- [ ] Training slot limit is enforced.
- [ ] Companion active skill cooldown persists across save/load.
- [ ] Companion passive bonus applies only once.
- [ ] Gear recipe consumes exact materials.
- [ ] Gear item is created exactly once.
- [ ] Gear slot compatibility is checked.
- [ ] Quick Swap handles missing/locked equipment.
- [ ] Leader deployment condition is enforced if relevant.
- [ ] Jewel socket capacity is enforced.
- [ ] Duplicate jewel restrictions work.
- [ ] Jewel fusion uses exact recipe.
- [ ] Jewel removal follows explicit refund/destruction policy.
- [ ] Sigil socket is distinct from Jewel socket.
- [ ] Relic set bonus recalculates correctly.
- [ ] Duplicate relic/shard conversion is deterministic.

## 51. World map, gathering, hunting, and AI

- [ ] Map coordinates resolve to the intended object.
- [ ] Impassable terrain blocks pathfinding.
- [ ] Travel time preview matches dispatch result.
- [ ] Travel starts exactly once.
- [ ] Depleted resource node cannot be gathered.
- [ ] Node depletion returns troop state correctly.
- [ ] Gathering respects carry capacity.
- [ ] Inventory/storage overflow is handled.
- [ ] Returning march is restored on load.
- [ ] Monster hunt energy is consumed once.
- [ ] Monster resistance is applied correctly.
- [ ] Monster reward is granted once.
- [ ] AI faction obeys troop availability.
- [ ] AI travel and player travel use the same time model.
- [ ] AI raid respects guard/protection policy.
- [ ] AI can recover from battle defeat.

## 52. Quest, event, and council

- [ ] One action increments the intended quest counters.
- [ ] Duplicate action event does not duplicate progress.
- [ ] Quest claim is one-time.
- [ ] Expired quest cannot be claimed.
- [ ] Daily reset is consistent across time zones.
- [ ] Weekly reset does not reset daily data incorrectly.
- [ ] Event completion at boundary time follows explicit rule.
- [ ] Event reward table version is recorded.
- [ ] Offline catch-up behaves as intended.
- [ ] Council helper is not double-booked.
- [ ] Council time reduction applies once.
- [ ] Rally contribution is included once.
- [ ] Rally departure blocks changes that are no longer allowed.
- [ ] Failed rally does not keep locked AI units forever.

## 53. Save, update, and performance

- [ ] Save can be created, closed, reopened.
- [ ] Save writes are atomic.
- [ ] Previous good save is backed up.
- [ ] Corrupt save does not overwrite backup.
- [ ] Migration preserves all entity IDs.
- [ ] Migration does not duplicate jobs/rewards.
- [ ] Update does not replace save directory.
- [ ] Hash/signature mismatch prevents installation.
- [ ] Failed update rolls back.
- [ ] New build can load an old supported save.
- [ ] Unsupported save version shows a safe message.
- [ ] No internet is required for gameplay after installation.
- [ ] 4 GB RAM target remains within measured memory budget.
- [ ] Low-effects mode reduces visible animation load.
- [ ] Background objects are culled.
- [ ] A long battle does not create unbounded event queues.

---

# PART XIII — IMPLEMENTATION ORDER AND RELEASE GATES

## 54. P0: core playable foundation

1. City renderer and building selection.
2. Building definitions and upgrade data.
3. Five-resource economy and storage.
4. Construction state machine.
5. Timestamp-based offline settlement.
6. Local save, atomic write and backup.
7. Research tree with real effects.
8. Troop definitions, training and ownership state.
9. One deterministic battle mode.
10. One enemy/monster encounter.
11. Activity report and rewards.
12. Save/update compatibility tests.

## 55. P1: complete strategic loop

1. World map with 3 biomes.
2. Resource node gathering and return.
3. Army formations.
4. Hero roster and campaign.
5. Healing and casualty policy.
6. Equipment crafting and leader loadout.
7. AI faction city development.
8. AI attack and defence.
9. Quest/achievement layer.
10. Merchant rotation.

## 56. P2: collection and long-term progression

1. Companion system.
2. Relic Archive.
3. Advanced research branches.
4. Fortress/Darknest-style multi-wave PvE.
5. Arena AI league.
6. Weekly events and campaigns.
7. More regions and enemy factions.
8. More equipment/hero/monster variety.

## 57. P3: future online expansion only

1. cloud account and cross-device save;
2. server-authoritative timer;
3. real guild/member system;
4. chat/friends;
5. player-to-player trade;
6. live reinforcement and rally;
7. PvP city attack;
8. Kingdom vs Kingdom;
9. guild territory wars;
10. moderation, anti-cheat, telemetry and production operations.

### Release gate

A milestone is complete only when:
- its mechanics are implemented;
- its edge cases are tested;
- it persists through save/load;
- it works after game update;
- it has no blocking regression;
- it runs within target hardware budget;
- it is documented for the next subsystem.

A system must not be marked complete because a menu or animation exists.

---

# PART XIV — OPEN ITEMS REQUIRING DIRECT CLIENT VERIFICATION

The following facts are particularly version-sensitive or cannot be confirmed completely from public pages alone. They must be checked against a current Lords Mobile client if exact parity research is required:

1. Current building unlock and upgrade dependency matrix for all levels.
2. Exact construction/research/training bonus stacking order.
3. Exact guild-help cap and timer-minimum rules at each Castle level.
4. Current troop tier availability and exact tier names/stats.
5. Current formation grid layout and all research prerequisites.
6. Exact troop counter percentages and target-selection rules.
7. Current casualty allocation for every battle mode.
8. Current Hero Skill and Battle Skill count/activation rules for every hero.
9. Current Hero Stage chapter count, entry costs, crown rules and sweep eligibility.
10. Current Colosseum entry and constellation reset behavior.
11. Current Familiar pact pools, growth requirements, skillstone requirements and trigger conditions.
12. Current equipment slot/grade/tempering rules and required player level.
13. Current jewel and sigil slot/duplicate/replacement rules.
14. Current artifact list and acquisition sources.
15. Current event types, timing, eligibility and reward tables.
16. Current Monster Hunt energy, lineups, damage ramp and shared HP rules.
17. Current resource node types, levels, quantity, respawn and material drop rules.
18. Current Guild Expedition, Dragon Arena and Wonder War rules.
19. Current title assignment and global effect rules.
20. Current daily reset time by account and region.

This is not a blocker for designing our own mechanics. It is a blocker only if someone claims exact numerical or content parity with the newest Lords Mobile client.

---

# PART XV — SOURCE REGISTER

Sources are grouped by confidence. Search excerpts and page snapshots were reviewed on 30 November 2026. Some community pages are historical and should be treated as system clues rather than current balance authority.

## A. Official/current sources

1. [Lords Mobile — Google Play listing](https://play.google.com/store/apps/details?gl=ID&id=com.igg.android.lordsmobile) — updated 27 November 2026; current high-level feature snapshot including online requirement, 4 troop types, 6 formations, five-hero RPG campaign, Guild Expedition, artifacts, guild warfare and 3D battle presentation.
2. [IGG Customer Support — Castle](https://cs-ticket.igg.com/faq/content/115032?gid=1051029902) — Castle as main progression gate, hourly resource production/food upkeep view, early resource building level exception, Castle skin and fortification unlock notes.
3. [IGG Official Game Tips Hub](https://lordsmobile.igg.com/project/game_tool/) — official guide categories for Game Guide, Heroes, Elite Stages, Equipment, Hunting, Darknests, Jewels, Other Tips and helper calculators.
4. [IGG Official Hunting Guide](https://lordsmobile.igg.com/project/game_tool/index.php?action=play_content&cate=4) — hero lineups, monster strength type, hero role examples, and Leader equipment condition. Published 15 April 2019.
5. [IGG Official Jewels Guide](https://lordsmobile.igg.com/project/game_tool/index.php?action=play_content&cate=6) — jewel grades, fusion/downgrade, socket rules, equipment modifiers. Published 15 April 2019.
6. [Lords Mobile Login Gifts FAQ](https://lordsmobile.org/login-gifts-system-faqs/) — historical login cycle/reset behavior. Published 31 May 2019; republished 27 April 2025.

## B. Detailed community documentation

7. [Lords Mobile Wiki — Building categories](https://lordsmobile.fandom.com/wiki/Category:Buildings) — building families and fixed/permanent distinctions.
8. [Lords Mobile Wiki — Construction](https://lordsmobile.fandom.com/wiki/Construction) — construction time modifiers and building system.
9. [Lords Mobile Wiki — Farm](https://lordsmobile.fandom.com/wiki/Farm) — food output, capacity and troop upkeep.
10. [Lords Mobile Wiki — Academy](https://lordsmobile.fandom.com/wiki/Academy) — building requirements and research connection.
11. [Lords Mobile Wiki — Research](https://lordsmobile.fandom.com/wiki/Research) — research families, durations and cost context.
12. [Lords Mobile Wiki — Military](https://lordsmobile.fandom.com/wiki/Military) — troop-specific research and stats.
13. [Lords Mobile Wiki — Army Leadership](https://lordsmobile.fandom.com/wiki/Army_Leadership) — army lineups and capacity-related research.
14. [Lords Mobile Wiki — Army Lineup](https://lordsmobile.fandom.com/wiki/Army_Lineup) — phalanx/wedge and counter formation relationships.
15. [Lords Mobile Wiki — Training](https://lordsmobile.fandom.com/wiki/Training) — troop creation and time modifiers.
16. [Lords Mobile Wiki — Hero](https://lordsmobile.fandom.com/wiki/Hero) — hero progression, skills, rank, grade and command.
17. [Lords Mobile Wiki — Hero Stage](https://lordsmobile.fandom.com/wiki/Hero_Stage) — Normal/Elite/Challenge, stamina, crowns and sweeps.
18. [Lords Mobile Wiki — Familiar](https://lordsmobile.fandom.com/wiki/Familiar) — stages, runes, skills and companion effects.
19. [Lords Mobile Wiki — Monsterhold](https://lordsmobile.fandom.com/wiki/Monsterhold) — familiar management and pact inventory.
20. [Lords Mobile Wiki — Equipment](https://lordsmobile.fandom.com/wiki/Equipment) — gear slots, grade, tempering and Quick Swap.
21. [Lords Mobile Wiki — Artifact](https://lordsmobile.fandom.com/wiki/Artifact) — artifact collection, records, stars and blessing.
22. [Lords Mobile Wiki — Monster Hunting](https://lordsmobile.fandom.com/wiki/Monster_Hunting) — hunt lineup, energy and damage.
23. [Lords Mobile Wiki — Gathering](https://lordsmobile.fandom.com/wiki/Gathering) — resource tiles, collection and material drops.
24. [Lords Mobile Wiki — Resource Tile](https://lordsmobile.fandom.com/wiki/Resource_Tile) — resource quantity and gathering rates.
25. [Lords Mobile Wiki — Kingdom Map](https://lordsmobile.fandom.com/wiki/Kingdom_Map) — terrain and map objects.
26. [Lords Mobile Wiki — Darknest](https://lordsmobile.fandom.com/wiki/Darknest) — NPC stronghold, rally and special PvE casualty rules.
27. [Lords Mobile Wiki — Rally](https://lordsmobile.fandom.com/wiki/Rally) — wait period and coalition dispatch.
28. [Lords Mobile Wiki — Guild](https://lordsmobile.fandom.com/wiki/Guild) — permissions, member roles, help, supply, garrison and reinforcement.
29. [Lords Mobile Wiki — Guild Gift](https://lordsmobile.fandom.com/wiki/Guild_Gift) — shared gifts, expiry and gift level.
30. [Lords Mobile Wiki — Admin Quest](https://lordsmobile.fandom.com/wiki/Admin_Quest) — refresh cycle, grade and rewards.
31. [Lords Mobile Wiki — Guild Quest](https://lordsmobile.fandom.com/wiki/Guild_Quest) — guild quest cycle, grade and rewards.
32. [Lords Mobile Wiki — Turf Quest](https://lordsmobile.fandom.com/wiki/Turf_Quest) — event progress generated by core actions.
33. [Lords Mobile Wiki — Daily Quest](https://lordsmobile.fandom.com/wiki/Daily_Quest) — activity points and daily reward chests.
34. [Lords Mobile Wiki — Solo Event](https://lordsmobile.fandom.com/wiki/Solo_Event) — phase and scoring structure.
35. [Lords Mobile Wiki — Hell Event](https://lordsmobile.fandom.com/wiki/Hell_Event) — time-boxed phase scoring.
36. [Lords Mobile Wiki — Colosseum](https://lordsmobile.fandom.com/wiki/Colosseum) — five-hero ranking and attack/defence formation.
37. [Lords Mobile Wiki — Cargo Ship](https://lordsmobile.fandom.com/wiki/Cargo_Ship) — rotating trade offers and lock behavior.
38. [Lords Mobile Wiki — Shelter](https://lordsmobile.fandom.com/wiki/Shelter) — protected leader/march and expiry.
39. [Lords Mobile Wiki — Infirmary](https://lordsmobile.fandom.com/wiki/Infirmary) — wounded/casualty rules and healing.
40. [Lords Mobile Wiki — Prison](https://lordsmobile.fandom.com/wiki/Prison) — captured leader and execution timer.
41. [Lords Mobile Wiki — Altar](https://lordsmobile.fandom.com/wiki/Altar) — timed military boost after captured leader execution.
42. [Lords Mobile Wiki — Battle Fury](https://lordsmobile.fandom.com/wiki/Battle_Fury) — actions that trigger Fury and restrictions.
43. [Lords Mobile Wiki — Might](https://lordsmobile.fandom.com/wiki/Might) — power sources and loss conditions.
44. [Lords Mobile Wiki — Talent](https://lordsmobile.fandom.com/wiki/Talent) — military/economy talent tree.
45. [Lords Mobile Wiki — Title](https://lordsmobile.fandom.com/wiki/Title) — kingdom and player titles/boosts.
46. [Lords Mobile Wiki — Treasure Trove](https://lordsmobile.fandom.com/wiki/Treasure_Trove) — deposit duration and upgrade concept.
47. [Lords Mobile Wiki — Workshop](https://lordsmobile.fandom.com/wiki/Workshop) — crafting, materials, inventory and equipment filters.
48. [Lords Mobile Wiki — Jewel](https://lordsmobile.fandom.com/wiki/Jewel) — fusion, sockets and removal details.
49. [Lords Mobile Wiki — Events category](https://lordsmobile.fandom.com/wiki/Category:Events) — event grouping and catalogue.

## C. Additional modern reference tools and guides

50. [Sentinel Game Academy — City & Buildings](https://br1greenhouse.github.io/SentinelGameAcademy/games/lords-mobile/03-citta-edifici.html?lang=en) — modern guide snapshot for building roles and progression recommendations.
51. [Sentinel Game Academy — Research Tree](https://br1greenhouse.github.io/SentinelGameAcademy/games/lords-mobile/07-ricerca.html?lang=en) — research families and strategic dependency.
52. [Apex — Research Cost and Time](https://apex.axtropy.com/guides/lords-mobile-research-cost) — modern research tree count/cost/time snapshot dated 22 October 2026; third-party calculations.
53. [Apex — Talents](https://apex.axtropy.com/guides/lords-mobile-talents) — modern talent summary dated 2 November 2026.
54. [Lords Tools — Artifact Upgrade Guide](https://lordstools.com/artifact-upgrade-guide) — current artifact enhancement calculations.
55. [Lords Tools — Equipment catalogue](https://lordsmobile.win/en/equipment) — equipment and loadout tool snapshot.
56. [Lords Tools — Monster Hunting](https://lordstools.com/monster-hunting) — lineup and schedule reference.
57. [Lords Tools — Event Calendar](https://lordstools.com/event-calendar) — observed event schedule and explicit warning that IGG may change it.
58. [BlueStacks — Resource Building Guide](https://www.bluestacks.com/blog/game-guides/lords-mobile/lords-mobile-resource-building-guide-en.html) — resource building/storage and production context.
59. [BlueStacks — Structures and Buildings](https://www.bluestacks.com/blog/game-guides/lords-mobile-2/lords-mobile-structures-and-buildings-guide.html) — building functions and strategic role.

---

## Final audit status

**Lords Mobile reference audit: deep design pass documented.** The systems, interactions, state models, important edge cases, adaptation decisions, and regression requirements are now recorded.

**KingofLords implementation status: not started.** The repository contains documentation only. No runtime bug-free claim can be made until code exists and the acceptance matrix is executed.

**Next technical milestone:** build and test a thin playable slice containing the city scene, production/storage, one construction queue, one research node, one troop training order, local save/restore, and offline settlement. This vertical slice will validate the architecture before the project expands into the much larger feature set.


---

# PART XVI — MICRO-SYSTEMS AND OFTEN-MISSED DETAILS

This section records smaller features that are easy to omit during a broad genre audit, but which have real consequences for progression, data integrity, UX and balance.

## 58. Bag / inventory taxonomy and item lifecycle

### Reference behavior

Community documentation groups the Bag into five top-level tabs:
- Unique;
- Resource;
- Speed Up;
- Combat;
- Chest.

The bag also contains subcategories such as equipment, materials, Astralite/advanced gear materials, jewels, sigils, hero medals/trophies, familiar runes/fragments/pacts, and chests. This demonstrates that the item inventory is not a generic array of icons.

### KingofLords inventory taxonomy

Use typed item definitions and typed ownership records.

| Category | Examples for KingofLords | Runtime behavior |
|---|---|---|
| Unique | relocation token, account EXP token, permanent unlock token | Usually consumed once; often not stackable |
| Resource | sealed food/wood/stone/iron/gold packs | Opens into live resources after explicit use |
| Speed Up | construction, research, training, healing, travel time vouchers | Applied to a compatible active job |
| Combat | healing potion, battle preparation, scouting kit, temporary buff | Consumed by a named system with a clear effect |
| Chest | material chest, hero token chest, relic chest, reward box | Produces one or more items through a declared reward table |
| Equipment | weapon, armour, boots, accessory, shield | Equip, compare, dismantle or lock |
| Materials | ore ingot, timber core, monster scale, cloth, essence | Used by recipes, upgrades or progression |
| Hero items | hero medals/fragments, EXP books, skill manuals | Applied to one identified hero or roster-wide progression |
| Companion items | eggs, fragments, runes, pact seals, skill catalysts | Applied to one identified companion system |
| Jewels / sigils | socketable stat modifiers | Insert, replace or remove under explicit rules |
| Relic items | relic fragments, archive tokens, enhancement material | Collection progression |
| Event tokens | seasonal/limited currency | Used by a named event exchange and expiry policy |
| Currency | trade coins, council marks, arena seals | Used as a price, reward or contribution balance |

Do not put every number into the Bag. Live resources belong in the city resource ledger; owned consumables and equipment belong in inventory; currencies belong in separate account/currency balances with an explicit source and sink.

### Item-definition schema

Every item needs:
- stable item ID;
- localization/display key;
- item category and subcategory;
- stackable flag;
- maximum stack;
- unique/equipment flag;
- consume action type;
- target constraints;
- usage limit/cooldown;
- expiry timestamp if it expires;
- sell/dismantle behavior;
- binding/transfer rule if applicable;
- source list;
- reward/recipe table;
- icon/sprite reference;
- migration behavior.

### Inventory invariants

1. An item quantity is an integer and cannot be negative.
2. Non-stackable items must have unique instance IDs.
3. A stack cannot exceed its maximum.
4. Opening a chest must have a durable claim ID; reload cannot open it twice.
5. Using a speed-up must target one compatible active job.
6. A speed-up is consumed only after the target job is validated.
7. Equipment cannot be consumed while equipped or referenced by an active preset.
8. A material conversion must display input, output and overflow before confirmation.
9. An expired item cannot be used; its expiry settlement is idempotent.
10. An item disabled by a later content patch must remain visible with a safe explanation, not disappear.
11. A chest reward must be granted exactly once even if the app closes during the opening animation.
12. Reward animation is a presentation layer; the item ledger is the source of truth.

### Currency ledger

For each currency:
- current balance;
- earned total;
- spent total;
- source transaction ID;
- sink transaction ID;
- optional daily cap;
- optional expiry;
- optional restriction;
- UI placement.

KingofLords should use a small set of currencies. Avoid reproducing premium currencies or monetized currencies in the offline test build. An offline arena seal or council mark should exist only if it has a meaningful source and a meaningful shop/sink.

## 59. Resource packs, speed-up items, and consumable stacking

The distinction between a live resource and a resource pack is important:
- A resource pack is an inventory item.
- Opening it adds value to the live resource ledger.
- A live resource is subject to storage capacity.
- A pack can be held in the Bag without occupying city storage until opened.

For KingofLords, resource pack opening must preview:
- resource type;
- item quantity;
- expected resource output;
- current storage;
- storage after opening;
- overflow result.

Speed-up items must specify their target:
- Construction;
- Research;
- Training;
- Healing;
- Travel;
- Companion training.

Do not let a generic speed-up accidentally affect every timer type.

### Consumable stack rules

- A quantity selector cannot exceed inventory quantity.
- Bulk-use computes the final result before applying.
- Bulk-use must be one transaction, or each item consumption must be individually recoverable.
- A use button disables while the transaction is pending.
- Rapid repeated clicks cannot consume the same stack twice.
- If a bulk reward partly exceeds storage, the game must state whether it rejects the whole action, accepts partial value, or converts overflow.
- Use confirmation is necessary for rare/unique items, but ordinary low-value consumables should not require repetitive confirmation dialogs.

## 60. Mail, reports, notifications, and archive retention

### Reference behavior

Community documentation separates Mail into:
- System;
- Reports;
- Mail;
- Saved.

Reports can include battle/gathering/activity results. The interface has finite retention limits in some folders, with older messages removed as new messages arrive; saved mail has a separate limit. Exact current caps should be verified in the live client.

### KingofLords message types

1. System notice: update, unlocked feature, tutorial, important world event.
2. Activity report: construction/research/training complete, gathering return, crafting completion.
3. Battle report: attack, defence, PvE, arena, monster hunt.
4. Reward notice: quest/event/achievement payout.
5. Council message: AI companion help, decline, rally, supply or warning.
6. Event notice: start, phase change, expiry and reward claim.
7. Save/update notice: backup created, migration completed or rollback occurred.

### Report lifecycle

Created → Unread → Read → Saved/Pinned or Archived → Expired/Deleted.

Important:
- The report record and the notification badge are different pieces of state.
- Reading a report must not claim a reward.
- Deleting a report must not reverse its battle/resource settlement.
- Pinned reports must not be automatically deleted.
- Critical reports must have a longer retention policy than routine activity messages.
- Battle reports should have a compact summary plus a full structured detail record.
- A report must reference a stable event/job/battle ID.
- A notification should not duplicate because the game was opened twice.
- A notification that was dismissed should not reappear on every frame.
- The inbox must show why a report exists and what action is available, if any.

### KingofLords retention decision

- Keep the most recent 100 ordinary activity messages.
- Keep a larger rolling window of battle reports (for example 500 compact summaries) or archive them to a local report history.
- Never delete the only record needed for save recovery or bug investigation.
- Pinning a report protects it from automatic pruning.
- Keep a structured battle snapshot separately from its visual mail card.
- Retention caps must be configurable data, not hard-coded in several UI components.

The exact counts above are KingofLords implementation proposals, not Lords Mobile's current limits.

## 61. Castle overview, City statistics, skins, and fortification

### Official Castle behavior

The official IGG support page says Castle is the most important building and upgrading it unlocks buildings/features, increases building level caps and troop capacity. It also says the Castle screen can show hourly production for all resources and hourly food upkeep. The same support page documents Castle Skin button unlock at Castle level 9 and Castle Fortify unlock at level 25.

Community documentation describes Castle skins as both visual identity and a source of bonuses, with skin appearance being separate from the bonus unlocked by owning/upgrading it. Exact current bonus rules can vary.

### KingofLords City Overview

The main Castle/Keep panel should summarize:
- Keep level and next unlock;
- building level cap;
- army capacity;
- troop count and upkeep;
- hourly production by resource;
- resource storage/capacity;
- wall integrity;
- active construction/research/training queues;
- current city buffs;
- current threat/guard state;
- city power and source breakdown.

The player should not need to open five different building panels just to understand the city's current economy.

### Skin model

Separate three states:
1. Skin owned/unlocked.
2. Skin currently applied visually.
3. Skin bonus active.

This supports a cosmetic system where the player can keep a favourite appearance while another unlocked skin's bonus is active, if the rules allow it.

### KingofLords skin/fortification rules

- Use original skin art and names.
- Castle skin is optional cosmetic/collection content; never required for core progression.
- Passive bonus source and visual appearance are distinct.
- Fortification level/stars must show exact cost and stat effect.
- Skin progression cannot be upgraded beyond its cap.
- A skin's effect is recalculated once after equip/upgrade.
- Changing the active city appearance must not change unrelated city layout.
- Castle skin art must not be mistaken for Castle building level.
- If a skin bonus requires application, the UI must say so explicitly.
- No Lords Mobile castle art or named skins should be copied.

## 62. Relocation, kingdom migration, and map identity

### Reference behavior

The official IGG Other Tips guide documents a Novice Relocator for very early accounts and Migration Scrolls for more advanced Castle levels. Community FAQ sources differ on the exact novice eligibility window (some describe three days, others seven days), which is a clear example of version drift. Migration may also depend on target kingdom age/protection, relative ranking, migration item cost and allowed resource transfer. Some rankings reset on migration.

### Why this exists

Relocation is more than moving a castle sprite. It changes which competitive world/kingdom the account belongs to and can affect:
- map position;
- neighbours and targets;
- guild membership;
- ranking;
- resource transfer;
- event eligibility;
- kingdom age/protection;
- migration item consumption.

### KingofLords decision

Do not implement real kingdom migration for offline v0.1. If later needed:
- move between campaign regions, not real online kingdoms;
- validate region unlock and campaign condition;
- check active marches, queued battles, events and rally participation;
- convert only the resource amount allowed by the destination's defined storage;
- state what happens to arena rank, NPC diplomacy and region quests;
- preserve player identity, hero roster, building levels and save ID;
- use an explicit confirmation summary before relocation;
- preserve the old region state as a campaign record if the narrative requires it.

### Migration edge cases

- player has a travelling army;
- player is in a battle or rally;
- target region is not unlocked;
- target region has a power cap/age restriction;
- player holds more resources than destination allows;
- player has unclaimed event rewards;
- a regional event is currently active;
- the player has an active guard/shield/shelter;
- relocation item is consumed but map movement fails;
- map marker moves but old city position remains in the save;
- old region still treats the player as owner of a fortress.

For offline testing, this entire feature is P3 unless region choice is central to the campaign.

## 63. Castle power and city statistics aggregation

A detailed strategy game needs a predictable pipeline for calculating bonuses from:
- buildings;
- research;
- talents;
- leader gear;
- jewels/sigils;
- hero battle skills;
- companion passives;
- relics;
- temporary boosts;
- titles;
- formation;
- terrain;
- event modifiers;
- difficulty modifiers.

### Stat source model

Each modifier must define:
- modifier ID;
- stat ID;
- source type and source instance;
- affected entity/type;
- flat or percentage value;
- additive or multiplicative stacking;
- condition;
- active period;
- stacking group;
- priority/order;
- snapshot rule;
- display label.

### Recalculation pipeline

1. Resolve base stat from unit/building definition.
2. Apply permanent base upgrades (level/rank/tier).
3. Apply permanent account-level research/talent bonuses.
4. Apply equipment/jewel/companion/relic modifiers.
5. Apply temporary buffs/debuffs.
6. Apply formation/terrain/mode context.
7. Clamp to allowed minimum/maximum.
8. Generate a source breakdown for UI/debugging.
9. Freeze a snapshot when a job or battle requires stable stats.

The order above is a proposed KingofLords rule. It must be documented and tested; do not assume Lords Mobile uses this exact order.

### Critical edge cases

- same modifier is loaded from both equipment and cached aggregate;
- expired buff remains active after loading;
- buff is removed but one battle snapshot incorrectly changes retroactively;
- hero bonus applies to a troop family not matching its type;
- research bonus is applied both to base stat and final stat;
- percentage bonus stacks additively in one screen and multiplicatively in another;
- a rounding step creates one free resource every transaction;
- a skin bonus is active even though the skin is only equipped, or vice versa;
- a temporary modifier expires during a battle;
- a city-level bonus is accidentally applied to a world map battle;
- stat panel shows values that differ from the battle simulator.

### Required debugging view

During development, add a hidden/QA stat inspector that shows:
- base stat;
- each applied source;
- value before/after;
- stacking group;
- conditional reason;
- final stat.

This one tool will save a large amount of time when tuning hundreds of bonuses.

## 64. Additional quality-of-life details

Small features that make the reference game's dense interface manageable:
- resource counters show capacity as well as amount;
- city overview exposes hourly production and upkeep;
- global queue panel provides a single place to monitor active timers;
- building cards show current/next level values;
- research nodes explain which systems they affect;
- army selection distinguishes available vs deployed units;
- march list shows destination, ETA and return time;
- map bookmarks avoid repeated coordinate navigation;
- inventory filters separate materials, gear and consumables;
- battle reports are searchable/filterable;
- saved mail/report is protected from pruning;
- boost panel displays active source and expiry;
- Quick Swap presets distinguish economy, research, construction, gathering and battle roles;
- calculators or previews show total resource/time cost before a multi-level project;
- a Drill/sandbox mode can test army formation without spending real troops;
- stage sweep/fast-clear reduces repetitive farming after mastery;
- event panel displays objective progress and claim state;
- activity history explains why a Might/Power number changed;
- Castle upgrade results preview all new unlocks/caps;
- resource storage overflow is explained before a reward is claimed;
- optional low-effects mode and reduced animation setting preserve low-spec playability.

---

# PART XVII — CURRENT LIVE FEATURES AND VERSION DRIFT

## 65. Current official store snapshot

The Google Play listing available at the audit date describes:
- four troop types;
- six troop formations;
- a five-hero RPG-style campaign;
- artifacts;
- guild alliances and warfare;
- Guild Expedition as Guild-vs-Guild territory expansion;
- troops not perishing in that special battleground;
- a 2026 event called Kingdom Reckoning;
- a one-versus-one Kingdom Clash with quests and territory rewards;
- a trial Guild Expedition variant called Desert Storm with four guilds per group and a 60-minute duration;
- a rule that leaving that Desert Storm trial restores troops, traps and Castle Wall, with no re-entry;
- a 90% reduction in healing cost/time for that trial.

These are current store-description facts as shown at audit time, not a guarantee those exact rules apply to every mode or future event.

### KingofLords design lesson

Special event modes can override the main game's casualty rules. A battle engine therefore needs a **mode policy**:
- casualties permanent or recoverable;
- healing cost/time multiplier;
- wall/trap restore behavior;
- re-entry allowed;
- participant cap;
- event clock;
- scoring/territory objective.

Do not hard-code one casualty policy across the whole game.

## 66. Current version audit cautions

- Official listing is current for broad features but not detailed formulas.
- Official help centre gives reliable rules for specific support topics, but does not document every internal calculation.
- Official guides from 2019 explain systems but may be outdated.
- Community wiki is highly detailed but has maintenance/age gaps.
- Third-party tools may contain newer calculations but remain unofficial.
- Any exact timer, price, percentage, drop rate, unlock level, troop stat or reset schedule must be labelled as a reference snapshot with source date.

---

# PART XVIII — ADDITIONAL OPEN VERIFICATION ITEMS

The initial deep audit already listed 20 client-verification items. Add these granular checks:

21. Current exact Bag category list and subcategory navigation.
22. Current item stack limits and expiry rules for every item type.
23. Current mail/report folder limits and automatic pruning behavior.
24. Current saved report/mail capacity and whether pinned items are protected.
25. Current Castle Overview values and which hourly rates are included.
26. Current Castle Skin passive bonus vs active visual skin behavior.
27. Current Castle Fortify star requirements, caps and stat effects.
28. Current difference between normal Resource buildings' storage and central Vault protection.
29. Current food-negative behavior and any side effects by account progression.
30. Current speed-up item category compatibility and bulk-use rules.
31. Current Guild Coin sources and daily caps.
32. Current Quick Swap loadout count, unlocks, and equipment restrictions.
33. Current exact Novice Relocator eligibility period (older official material and current community references differ between 3 and 7 days).
34. Current kingdom migration resource transfer, ranking reset, target age and protection rules.
35. Current special-event battle policies (casualty, trap/wall restoration, re-entry and healing multiplier).
36. Current mail/report notification and deletion behavior after app updates.
37. Current stat stacking order across research, talents, equipment, jewels, titles, skin, familiar and buffs.
38. Current quest/event scoring boundary when an action starts before event start and completes after it.
39. Current resource tile arrival contention and node respawn behavior.
40. Current exact event schedule and reset timezone by account/region.

---

# PART XIX — ADDITIONAL SOURCE REGISTER

60. [IGG Support — Castle](https://cs-ticket.igg.com/faq/content/115032?gid=1051029902) — current support explanation of Castle progression, hourly production/upkeep, Castle Skin unlock at level 9, and Fortify unlock at level 25.
61. [Google Play — Lords Mobile: Kingdom Wars](https://play.google.com/store/apps/details?gl=ID&id=com.igg.android.lordsmobile) — current store snapshot including 2026 Kingdom Reckoning and Guild Expedition: Desert Storm details.
62. [Lords Mobile Wiki — Bag](https://lordsmobile.fandom.com/wiki/Bag) — five top-level inventory tabs and item classification.
63. [Lords Mobile Wiki — Guild Coin](https://lordsmobile.fandom.com/wiki/Guild_Coin) — currency sources and help/event reward context.
64. [Lords Mobile Wiki — Mail](https://lordsmobile.fandom.com/wiki/Mail) — mail/report folders and retention behavior.
65. [Lords Mobile Wiki — Castle Skin](https://lordsmobile.fandom.com/wiki/Castle_Skin) — skin ownership, appearance and bonus mechanics; community source.
66. [Lords Mobile Wiki — Quick Swap](https://lordsmobile.fandom.com/wiki/Quick_Swap) — equipment loadout profiles and unlock context.
67. [IGG Official Tips — Migration Info](https://lordsmobile.igg.com/project/game_tool/index.php?action=play_content&cate=7) — historical official migration restrictions and scroll use.
68. [Lords Mobile Wiki — FAQ: Kingdom relocation](https://lordsmobile.fandom.com/wiki/Frequently_Asked_Questions_%28FAQ%29) — community explanation of relocation and novice relocator use; note date discrepancy with older official guide.
69. [Lords Mobile Wiki — Resource Tile](https://lordsmobile.fandom.com/wiki/Resource_Tile) — map resource tile types, quantities and gathering context.
70. [Lords Mobile Wiki — Food](https://lordsmobile.fandom.com/wiki/Food) — food production/consumption and upkeep context.

---

## Updated deep audit status

This addendum brings the audit down to the level of inventory lifecycle, report retention, city summary, castle skin/fortification, kingdom relocation, modifier aggregation and current event-specific battle policies.

It does not change the core limitation: this is a design audit of the reference game and a specification for KingofLords. The repository still has no game code or executable, so zero implementation bugs cannot yet be claimed. The documented checks become mandatory regression gates once each corresponding subsystem exists.
