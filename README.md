# KingofLords

**KingofLords** is an original kingdom-strategy game project by The Choco Studios. Its design studies the connected gameplay systems of large-scale mobile kingdom strategy games, using Lords Mobile as a mechanical reference while creating original world-building, characters, assets, UI, rules, and progression.

## Project direction

- **Genre:** Kingdom strategy, hero RPG, tactical army combat.
- **Testing target:** Offline single-player with AI-controlled rival kingdoms.
- **Visual target:** Lightweight 2D fantasy strategy game.
- **World simulation:** Timestamp-based construction, research, training, travel, and offline progression.
- **Performance constraint:** Designed and tested for low-spec Windows PCs, including 4 GB RAM devices.
- **Desktop/update direction:** Lightweight desktop shell and automatic updater; implementation stack remains subject to a verified prototype.

## Project knowledge and engineering documents

- [Reference Knowledge Base](docs/REFERENCE_KNOWLEDGE_BASE.md) — consolidated study notes covering the major gameplay systems, reference patterns, progression loops, and adaptation principles.
- [System Interaction Map](docs/SYSTEM_INTERACTION_MAP.md) — system ownership boundaries, dependency graph, domain events, transaction boundaries, cross-system flows, and failure scenarios.
- [KingofLords Canonical Rulebook](docs/KINGOFLORDS_CANONICAL_RULEBOOK.md) — implementation contracts for state, economy, timers, battles, troops, Heroes, AI, saves, updates, performance, and definition of done.
- [Research Evidence Ledger](docs/RESEARCH_EVIDENCE_LEDGER.md) — source-confidence policy, version/date corrections, source clusters, and open verification requirements.
- [Lords Mobile Systems Audit](docs/LORDS_MOBILE_SYSTEM_AUDIT.md) — initial inventory of reference mechanics, adaptations, roadmap, risks, and acceptance criteria.
- [Lords Mobile Deep Systems Audit](docs/LORDS_MOBILE_DEEP_SYSTEMS_AUDIT.md) — detailed mechanical reverse-design audit with building behavior, queues/timers, battles, Heroes, Familiars, equipment, events, edge cases, current feature notes, and regression tests.
- [Vertical Slice 0.1.0](docs/VERTICAL_SLICE_IMPLEMENTATION.md) — current playable-scope implementation, local setup, save behavior, and verification boundary.

## Audit coverage

The deep reference audit contains **28 parts, 103 numbered sections, 134 source entries, and 220 regression checks across 5,364 lines**. It includes five research passes covering:
- city/economy, buildings, research, troops, formations and battle;
- Heroes, Familiars, equipment, jewels, artifacts and Armaments;
- world map, gathering, monster hunt, Darknests and casualty policies;
- guild systems, Guild Fest/Bash/Showdown, Kingdom events, Vergeway and Limited Challenge;
- Heroic Saga, Battle Spirit, current version/event evidence and source corrections.

The source ledger distinguishes official descriptions, historical IGG guides, community references, third-party calculators and design inference. Exact live-client values remain marked for verification where sources are stale or conflicting.

## Development rules

1. Reproduce gameplay patterns at the systems level, not proprietary implementation or expressive content.
2. Do not copy Lords Mobile/IGG code, art, UI, names, characters, monsters, lore, audio, maps, levels, or other protected expressive content.
3. Build connected mechanics, not placeholder menus.
4. Keep the first playable scope small and fully testable before expanding.
5. Save data must survive game updates.
6. Offline progression must not depend on a continuously running server.
7. Keep multiplayer and cloud infrastructure out of the initial offline testing milestone.
8. Do not claim a feature or test is complete because its screen or animation exists; verify the underlying state transitions and persistence.

## Current implementation

**Vertical Slice 0.1.0 is implemented in the repository.** It contains a Canvas 2D city view, seven building types, five resources, timestamp-based production, one construction queue, building upgrades, local save/backup recovery, and offline catch-up. The domain test suite currently covers 14 regression cases.

- App source: `src/`
- Domain rules: `src/domain/`
- Save layer: `src/infrastructure/`
- Canvas city renderer: `src/render/`
- Tests: `tests/`
- Tauri desktop shell: `src-tauri/`
- Windows build workflow: `.github/workflows/desktop-build.yml`

The Windows NSIS installer is **not yet verified**. The source has passed the available local domain tests and TypeScript type check, but the npm registry was unreachable in the current build environment, so Vite production bundling could not be run here. The workflow is configured to perform the clean dependency install, test, frontend build, and Windows installer build on GitHub Actions. The packaged app still needs to be opened offline and measured on the actual 4 GB RAM target laptop before the provisional Tauri stack is approved.
