# KingofLords — Vertical Slice 0.4.0

**Milestone:** City, economy, research, troop training and deterministic army combat.  
**Status:** Core domain rules and UI are implemented. CI must pass the test/typecheck/frontend build and Windows installer; game startup and performance still require a real 4 GB RAM Windows device.

## Included in this slice

- Lightweight Canvas 2D city view with seven original buildings.
- Five resources: Food, Timber, Stone, Iron and Gold.
- Timestamp-based production with capacity limits and fractional-production remainder.
- One construction queue with snapshotted cost and duration.
- Five research nodes with level caps, Academy unlock requirements, production bonuses and military training-speed bonuses.
- Four troop families: Infantry, Ranged, Cavalry and Siege.
- One troop-training queue, batch capacity based on Barracks level, resource costs and completion settlement.
- Three original formations: Balanced Line, Defensive Phalanx and Breakthrough Wedge.
- Deterministic aggregate battle simulation with a seeded random stream, troop counter cycle, formation exposure, attack/defence modifiers, bounded rounds and textual timeline.
- Safe Drill, which records simulated casualties without removing real troops.
- Field Skirmish, which settles survivors, wounded reserve and permanent losses against explicit reserve capacity.
- Persisted battle reports with the original battle seed and input summaries; the latest 25 reports are retained.
- Construction, research and troop training settle chronologically in one offline simulation clock.
- Schema v4 local save with validation, last-known-good backup and migration from schema v1, v2 or v3.
- Four persistent rival kingdoms with distinct strategic profiles, independent economy/building/research/training queues, deterministic decision schedules and bounded activity histories.
- Offline rival simulation integrated into the same seven-day catch-up window as the player economy.
- Offline catch-up capped at seven days; device clock rollback does not advance the simulation.
- Tauri 2 Windows NSIS packaging with an application icon and GitHub Actions workflow.

## City, economy and research

The initial city contains Keep, Farmstead, Timber Yard, Stone Quarry, Iron Mine, Barracks and Academy. Their levels and economy outputs are defined centrally in `src/domain/definitions.ts`.

Production bonuses are applied only after the corresponding research job completes. A running research or troop-training job keeps its original cost and duration snapshot. Military Doctrine affects only training batches started after the research is complete.

Barracks level determines the maximum size of a single training batch (50 units per Barracks level). Troops are stored as compact integer counts, not one runtime object per soldier. A batch adds troops to the roster only after its timer completes.

## Battle rules

The engine is in `src/domain/battle.ts`; shared state types are in `src/domain/model.ts`. Combat calculation is independent of rendering and uses the same seed/snapshot to reproduce the same outcome.

- Infantry counters Cavalry, Cavalry counters Ranged, Ranged counters Infantry; Siege has no troop-family counter in this slice.
- Counter advantage is 1.24× and counter disadvantage is 0.82×.
- Formation data owns its slot/rank metadata, exposure and combat modifiers.
- Each round creates both sides' attack packets from the round-start health state and applies them simultaneously.
- Combat stops when one side has no HP or after 32 rounds.
- The practice opponent uses one fixed AI garrison and Defensive Phalanx. These local values are documented in `docs/BATTLE_RULES.md`.

Safe Drill does not alter real player troop counts. Field Skirmish removes fully dead units, adds wounded to a separate reserve and caps the reserve at 50,000 per troop type. When the reserve is full, additional wound candidates become permanent losses. Wounded troops cannot be redeployed yet; recovery is deferred until the Infirmary/healing milestone.

Construction, research, training and battle are not one global job queue. Battle resolves as an immediate deterministic command after the timestamp simulation has been settled.

## Save compatibility

Save schema v1 and v2 migrate through the existing v3 shape, then to v4. Save schema v3 receives four seeded rival realms at the save timestamp. Existing city, resources, research, ready/wounded troops, active jobs and battle reports are preserved. Before a migrated save replaces the current value, the raw pre-migration content is copied into the backup slot.

Battle reports and battle sequence are stored in the save. Current and backup saves are validated before use; unknown schema versions and invalid states are rejected rather than silently rewritten.

## Local development

Requirements:
- Node.js 22.12 or newer.
- Rust stable and Microsoft C++ Build Tools for Windows desktop packaging.
- Microsoft Edge WebView2 Runtime.

Commands:

```bash
npm install
npm test
npm run dev
npm run build
npm run desktop:dev
npm run desktop:build
```

`npm run dev` runs the browser version locally. `npm run desktop:dev` opens the Tauri desktop shell. `npm run desktop:build` creates the NSIS installer on a correctly provisioned Windows build machine.

## Verification boundary

The automated suite covers production, capacity, construction, research, training, offline settlement, save validation/migration, deterministic battle replay, formation definitions, drill non-loss behavior, field casualty conservation, wounded capacity overflow, battle report persistence, rival decision determinism, rival resource bounds, independent queues and bounded AI activity logs.

A successful frontend build and installer compilation do not prove startup, offline operation, save persistence or memory use on the actual 4 GB RAM laptop. Those checks remain separate from CI compilation.
