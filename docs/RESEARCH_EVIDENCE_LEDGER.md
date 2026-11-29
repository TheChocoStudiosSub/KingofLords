# KingofLords — Research Evidence Ledger

> **Research review date:** 30 November 2026  
> **Purpose:** Track what each source can reliably support, its age, and how it may be used in KingofLords design.  
> **Full bibliography:** Part XV, XXII, XXIV, XXVI and XXVIII of [Lords Mobile Deep Systems Audit](LORDS_MOBILE_DEEP_SYSTEMS_AUDIT.md).

---

## 1. Source discipline

The project contains four types of evidence:

1. **Official IGG support/help:** strongest source for a specific support rule, but some pages are old and do not cover all internal math.
2. **Official store/version history:** strongest source for release descriptions and high-level feature statements. A store listing's update date and a version-history release date are not necessarily the same.
3. **Community wiki and player guides:** useful for detailed state rules, calculations, UI behavior and edge cases. These can be stale, contradictory or based on an earlier client.
4. **Third-party calculators/catalogues:** useful for current-looking tables and cross-checks, but not authoritative for hidden formulas or live account behavior.

### Rules for using sources

- Store the source date and exact claim together.
- Separate a feature's existence from its exact numeric values.
- Do not present a community calculation as official.
- Do not copy any Lords Mobile value into game balance without a KingofLords balancing decision.
- When sources conflict, mark the point as unresolved and prefer direct client verification.
- Never infer that a mode is currently active merely because its feature page exists.
- A search result snippet may be enough to locate a topic, but important numerical rules should be confirmed from an opened source or another independent reference.

---

## 2. Current store/version evidence snapshot

### Google Play listing

[Official Google Play page](https://play.google.com/store/apps/details?id=com.igg.android.lordsmobile) fetched on 30 November 2026:
- page's visible update metadata shows 31 July 2026;
- visible product naming includes the Transformers collaboration;
- feature description states 4 troop types, 6 troop formations, a five-Hero campaign, Artifact Hall, Guild Expedition and 3D animated battles;
- explicitly states that an internet connection is required.

**What it supports:** broad feature pillars and online-only classification.  
**What it does not support:** every later event rule or the newest version number.

### Apple App Store version-history notes

[Official App Store version history](https://apps.apple.com/us/app/lords-mobile-kingdom-wars/id1071976327) exposes version-specific changes. Search-visible records include:
- version 2.175 (28 September 2025): Kingdom Reckoning and Guild Expedition: Desert Storm were described in release notes;
- version 2.208 (21 October 2026, as indexed by a third-party version tracker): Heroic Saga/Battle Spirit/Armaments feature description;
- version 2.210 (24 November 2026, according to third-party release mirrors): Desert Storm trial changes.

**What it supports:** version-linked feature history when the version note is visible.  
**Limit:** store search mirrors/locales can expose different subsets of version history. Confirm actual in-game event details before copying values.

### Third-party version mirrors

- [AppDashboard — Lords Mobile](https://appdashboard.app/app/com.igg.android.lordsmobile)
- [AppMetis — Lords Mobile](https://appmetis.com/apps/google-play/lords-mobile-kingdom-wars--com.igg.android.lordsmobile)
- [IndieTower — Lords Mobile versions](https://indietower.com/apps/android/com.igg.android.lordsmobile)

These mirrors report version numbers, release dates and short update notes, but they are not official stores. Use them as corroboration and discovery aids only.

---

## 3. Official IGG sources

| Source | Subject | What it supports | Caution |
|---|---|---|---|
| [Game Tips hub](https://lordsmobile.igg.com/project/game_tool/) | Guide index and calculators | Official guide categories: Heroes, Elite Stages, Equipment, Hunting, Darknests, Jewels and tools | Hub is an index; open each guide |
| [Castle support](https://cs-ticket.igg.com/faq/content/115032?gid=1051029902) | Castle progression | Main progression building, unlocks, hourly production/upkeep, Castle Skin/Fortify feature gates | Verify values and levels in current client |
| [Darknests guide](https://lordsmobile.igg.com/project/game_tool/index.php?action=play_content&cate=5) | PvE rally/stronghold | Minimum participants, rally waiting options, Shield/Battle Fury exceptions, Dark Essence, enemy leaders/scouting, casualty handling | Published 15 April 2019; historical guide |
| [Equipment guide](https://lordsmobile.igg.com/project/game_tool/index.php?action=play_content&cate=3) | Leader gear | Separate construction, research, gold production, hunt, Familiar and combat equipment contexts | Published 15 April 2019; set values are snapshots |
| [Jewels guide](https://lordsmobile.igg.com/project/game_tool/index.php?action=play_content&cate=6) | Jewels and sockets | Grade/fusion/sockets and distinction from Sigils | Published 15 April 2019; counts may have changed |
| [Hunting guide](https://lordsmobile.igg.com/project/game_tool/index.php?action=play_content&cate=4) | Monster Hunt | Monster types, Hero choices and relevant equipment conditions | Published 15 April 2019; exact balance may have changed |
| [Official-origin Familiar awakening FAQ](https://lordsmobile.org/guide-guide-to-the-new-familiar-awakening-feature/) | Familiar combat | Elder requirement, Talent Orbs, Familiar Battle Slots and deployment | Historical guide/republished FAQ |

### Official Darknest facts confirmed in opened page

The IGG guide page opened on this research pass states:
- guild membership is required;
- Darknests are attacked through rallies with at least two participants;
- rally wait options listed are 5 minutes, 10 minutes, 1 hour and 8 hours;
- scouting/attacking a Darknest does not disable Shield or activate Battle Fury;
- victory removes the Darknest and grants Dark Essence;
- failure returns it to normal;
- the guide describes special troop recovery when Infirmary/Sanctuary capacity is available;
- troop/formation composition is randomly selected when the Darknest spawns and is not changed by later attacks;
- defending leader composition is useful for predicting which troop families are present;
- the guide emphasizes Dark Essence level as a major difficulty indicator.

This is high-confidence evidence of the historical design. Exact casualty percentages and current event behavior should be verified in-client.

---

## 4. Community documentation clusters

| Cluster | Key references | Why useful | Caution |
|---|---|---|---|
| Buildings/economy | Buildings, Castle, Farm, Construction, Resource Tile | Production, capacity, upkeep, unlocks | Old pages may miss new content |
| Research | Research, Military, Army Leadership | Tree families, dependencies, effects | Exact nodes and values change |
| Troops/formations | Troop, Army Lineup, Training, Battle Hall | Counter, tier, frontline, capacity and rally | Some combat internals are inferred |
| Hero | Hero, Hero Stage, Colosseum, Stamina, Limited Challenge | Roster, rank, skills, campaign, stamina and stages | Stage counts, costs and drop rates may change |
| Familiar | Familiar, Familiars, Monsterhold | Growth, pacts, runes, fragments, army talent | Some pages are historical |
| Gear/collection | Equipment, Jewel, Artifact, Quick Swap | Slots, loadouts, sockets, upgrades and contexts | Exact current tables need client check |
| World/PvE | Kingdom Map, Gathering, Resource Tile, Monster Hunting, Darknest | Movement, resource nodes, hunt and NPC encounters | Tile values and drop rates are version-sensitive |
| Guild/events | Guild, Guild Gift, Guild Fest, Guild Bash, Guild Showdown, Guild Expedition, Kingdom Clash | Quest boards, events, scoring, rally and territory | Event rules evolve frequently |
| UI/inventory | Bag, Mail, Title, Might, Shelter, Infirmary | Item handling, reports, protection, statistics | Limits/retention may change |

---

## 5. Modern third-party guides and calculators

| Source | Topic | Date/role | Use |
|---|---|---|---|
| [Lords Tools — Heroic Saga guide](https://lordstools.com/blog/heroic-saga-battle-spirit-hero-armaments) | Saga, Battle Spirit and Armaments | Published 1 Nov 2026, updated 25 Nov 2026 | New late-game progression, enchant/recast detail, effect families |
| [Lords Atlas — Heroic Saga](https://lordsmobile.win/en/guides/heroic-saga) | Saga assignment and reward data | Recent community client reference | Quest grades, timers, reward behavior and Armament details |
| [Apex — Research cost/time](https://apex.axtropy.com/guides/lords-mobile-research-cost) | Research tables | 22 Oct 2026 | Cross-check cost/time structure |
| [Apex — Talents](https://apex.axtropy.com/guides/lords-mobile-talents) | Talent tree | 2 Nov 2026 | Talent context and allocation |
| [Lords Tools — Event Calendar](https://lordstools.com/event-calendar) | Event schedule | Current community calendar | Event recurrence patterns; not a guaranteed future schedule |
| [Lords Tools — Artifact guide](https://lordstools.com/artifact-upgrade-guide) | Artifact upgrades | Current calculator/guide | Compare upgrade paths and materials |
| [Lords Atlas — Guild Expedition](https://lordsmobile.win/en/guides/guild-expedition) | Desert Storm event | November 2026 community guide | Event points/eligibility/rules; confirm in event panel |
| [Lords Atlas — Verge Guardians](https://lordsmobile.win/en/guides/verge-guardians-and-strength-in-numbers) | Vergeway | Recent community guide | Cards, Aether, stages and progression |
| [Lords Atlas — Training Budget](https://lordsmobile.win/en/tools/training) | Training | 10 Nov 2026 snapshot | Compare cost/time calculations |
| [Top Game Strategies — Hero Stages](https://topgamestrategies.com/games/lords-mobile/beginner-to-pro/lords-mobile-hero-stages-unlocking-heroes-guide) | Hero progression | Updated 31 Aug 2026 | Stamina planning, medals and sweep |

---

## 6. Important source corrections

### 6.1 Google Play date attribution

Earlier wording in the audit said the Google Play listing was updated 27 November 2026 and attributed Kingdom Reckoning/Desert Storm details to that listing. The page fetched on 30 November 2026 shows a visible metadata update date of **31 July 2026** and visible Transformers update text. The broad feature description is still useful, but later event notes belong to version history/release-note sources.

The [Deep Systems Audit Part XXVII](LORDS_MOBILE_DEEP_SYSTEMS_AUDIT.md) records this correction.

### 6.2 Kingdom Reckoning and Desert Storm

These mechanics remain valid research topics, but their source provenance is:
- version-specific App Store notes (including v2.175 dated 28 Sep 2025);
- later version-history notes;
- third-party release trackers that mirror those notes.

Do not say the current Google Play listing itself proves the latest Desert Storm/Kingdom Reckoning rules.

### 6.3 Heroic Saga and Armaments

Heroic Saga/Battle Spirit/Armaments are later additions visible in 2026 version history. Their detailed reroll ranges and chest outcomes are community-researched, not full official formulas. The existence and broad purpose are supported by version-note text; detailed probability/range data need live verification.

---

## 7. Open questions requiring live-client verification

These items are not safe to hard-code from old guides:
1. exact current Castle/Academy unlock matrix;
2. current construction/research/training modifier stacking order;
3. guild-help reduction cap and minimum timer behavior;
4. exact troop tier/formation unlocks and current stats;
5. target selection and counter multipliers;
6. battle casualty policy for every mode;
7. current Hero Stage chapter/stage count, stamina costs and Sweep requirements;
8. current Hero grade/rank/skill conditions;
9. current Familiar pact pools, growth/awakening requirements and triggers;
10. current equipment slots, tempering and loadout limits;
11. current Jewel/Sigil rules and duplicate restrictions;
12. complete current Artifact list and set milestone rules;
13. Heroic Saga current quest slots, grades, timer, rewards and assignment restrictions;
14. current Battle Spirit caps and context;
15. current Armament effect list, reroll probability and dice ranges;
16. current Vergeway chapter/stage/card cap and Aether behavior;
17. current Guild Fest attempt/board/score rules;
18. current Guild Bash contribution and summon rules;
19. current Guild Showdown registration/eligibility;
20. current Guild Expedition eligibility, scoring and exit behavior;
21. current Kingdom Reckoning score rules and post-event merge constraints;
22. current event reset timezone and schedule;
23. current tile gathering throughput and material drops;
24. current Mail/Report capacity and retention;
25. current Castle Skin and Fortify bonus conditions;
26. current relocation/migration constraints;
27. current stat stacking across Research, Talents, Gear, Jewels, Familiar, Artifact, Armament and temporary boosts.

---

## 8. How to add a new finding

Every new finding should be recorded in this shape:

| Field | Required value |
|---|---|
| Finding ID | Stable reference ID |
| Mechanic | Name of the system/rule |
| Exact claim | One precise statement |
| Source | URL and page name |
| Source type | Official / community / calculator / inference |
| Source date | Publication/update date if known |
| Observed date | When our research checked it |
| Confidence | High / medium / low |
| Scope | Which system/mode it applies to |
| KingofLords consequence | How it changes our design |
| Verification state | Confirmed / cross-checked / stale / needs client check |

A source without a clear claim is not useful evidence. A claim without a date/confidence label is a future bug waiting to happen.
