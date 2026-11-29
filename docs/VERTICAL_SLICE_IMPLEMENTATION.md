# KingofLords — Vertical Slice 0.2.0

**Milestone:** City, economy, research and troop training.  
**Status:** Core domain systems and UI are implemented. Automated tests and Windows packaging must pass CI; installation and performance still require a real 4 GB RAM Windows device.

## Included in this slice

- Lightweight Canvas 2D city view with seven original buildings.
- Five resources: Food, Timber, Stone, Iron and Gold.
- Timestamp-based production with capacity limits and fractional-production remainder.
- One construction queue with snapshotted cost and duration.
- Five research nodes with level caps, Academy unlock requirements, production bonuses and military training-speed bonuses.
- Four troop families: Infantry, Ranged, Cavalry and Siege.
- One troop-training queue, batch capacity based on Barracks level, resource costs and completion settlement.
- Construction, research and troop training settle chronologically in one offline simulation clock. Equal-time completions use a fixed priority: construction, research, training.
- Schema v2 local save with validation and last-known-good backup.
- Automatic migration from schema v1 to v2 while preserving existing city, resource and construction data.
- Offline catch-up capped at seven days; device clock rollback does not advance the simulation.
- Tauri 2 Windows NSIS packaging with an application icon and GitHub Actions workflow.

## Gameplay rules in this build

The initial city contains Keep, Farmstead, Timber Yard, Stone Quarry, Iron Mine, Barracks and Academy. Their levels and economy outputs are defined centrally in `src/domain/definitions.ts`.

Production bonuses are applied only after the corresponding research job completes. A running research or troop-training job keeps its original cost and duration snapshot. Military Doctrine affects only training batches started after the research is complete.

Barracks level determines the maximum size of a single training batch (50 units per Barracks level). Troops are stored as compact integer counts, not one runtime object per soldier. A batch adds troops to the roster only after its timer completes.

Construction, research and training have separate single-job queues. They may progress at the same time, but each queue accepts only one active job. Resource costs are paid once when the job starts.

## Save compatibility

Save schema v1 is migrated to v2 on load. Existing resources, building levels, player data, timestamps and active construction are kept; research levels and troop counts are initialized to zero and the new queues start empty. Saves are validated before writing. The last valid current save is copied to a backup before replacement. Unknown schema versions and invalid states are rejected rather than silently rewritten.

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

The automated suite covers production fractions and capacity, construction costs and settlement, research unlocks and production-effect timing, troop batch capacity and completion, simultaneous offline progression, clock rollback, catch-up limits, save validation, backup recovery and v1-to-v2 migration.

The CI Windows installer job requires `src-tauri/icons/icon.ico`; this file is now included and explicitly registered in the Tauri bundle config. A successful installer build still does not prove startup, offline operation, save persistence or memory use on the actual 4 GB RAM laptop. Those checks remain separate from CI compilation.
