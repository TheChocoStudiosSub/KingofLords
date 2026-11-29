# KingofLords

**KingofLords** is an original kingdom-strategy game project by The Choco Studios. Its design studies the connected gameplay systems of large-scale mobile kingdom strategy games, using Lords Mobile as a mechanical reference while creating original world-building, characters, assets, UI, rules, and progression.

## Project direction

- **Genre:** Kingdom strategy, hero RPG, tactical army combat.
- **Testing target:** Offline single-player with AI-controlled rival kingdoms.
- **Visual target:** Lightweight 2D fantasy strategy game.
- **World simulation:** Timestamp-based construction, research, training, travel, and offline progression.
- **Performance constraint:** Designed and tested for low-spec Windows PCs, including 4 GB RAM devices.
- **Desktop/update direction:** Lightweight desktop shell and automatic updater; implementation stack remains subject to a verified prototype.

## Design documentation

- [Lords Mobile Systems Audit](docs/LORDS_MOBILE_SYSTEM_AUDIT.md) — detailed inventory of reference mechanics, KingofLords adaptations, offline/AI replacements, priority roadmap, risks, and acceptance criteria.
- [Lords Mobile Deep Systems Audit](docs/LORDS_MOBILE_DEEP_SYSTEMS_AUDIT.md) — deeper mechanical reference, building-by-building behavior, queues/timers, troops/formations, heroes, familiars, equipment, world map, events, guild systems, offline simulation, save/update safety, edge cases, and regression tests.

## Development rules

1. Reproduce gameplay patterns at the systems level, not proprietary implementation or expressive content.
2. Do not copy Lords Mobile/IGG code, art, UI, names, characters, monsters, lore, audio, maps, or levels.
3. Build connected mechanics, not placeholder menus.
4. Keep the first playable scope small and fully testable before expanding.
5. Save data must survive game updates.
6. Offline progression must not depend on a continuously running server.
7. Keep multiplayer and cloud infrastructure out of the initial offline testing milestone.

## Current status

**Reference audit expanded through four research passes.** The deep audit now covers 26 parts, 99 numbered sections, 116 source entries, and 220 regression checks across 5,059 lines. Added coverage includes rally stat authority, formation geometry, troop tier allocation, Hero and Army Colosseum separation, Hero Stage progression, Familiar awakening, conditional gear/artifact effects, mode-specific casualty rules, Monster Hunt streaks, Guild Fest/Bash/Showdown, Kingdom Reckoning, Guild Expedition, Vergeway, and Limited Challenge. This is a design specification, not proof that the game is bug-free: no playable game implementation has been committed yet. The next milestone is a vertical slice proving city rendering, resource production, construction timers, save/load, and offline progression.
