# KingofLords — Vertical Slice 0.1.0

**Milestone:** City and economy loop  
**Status:** First implementation pass. Engine rules are executable and covered by automated domain tests. Desktop packaging is configured but must pass Windows CI before the installer is considered verified.

## Included in this slice

- Lightweight Canvas 2D city view with seven original building representations.
- Five resources: Food, Timber, Stone, Iron and Gold.
- Timestamp-based production with capacity limits and fractional-production remainder.
- One construction queue, with upgrade costs paid at start and duration/cost snapshots stored in the job.
- Construction completion changes the building level only at its completion timestamp.
- Chronological production settlement around construction completion.
- Local save with schema version, validation and a previous-valid-save backup.
- Offline catch-up on launch, capped to seven days per settlement; clock rollback does not advance simulation.
- Tauri 2 Windows packaging configuration and a GitHub Actions installer workflow.

## Current rules for testing

The starting kingdom has level-one Keep, Farmstead, Timber Yard, Stone Quarry, Iron Mine, Barracks and Academy. All building definitions, starting balances, capacities, production rates and upgrade costs live in `src/domain/definitions.ts` so balance changes have one source of truth.

Production is calculated as whole resource units plus a fractional remainder. Each resource stops at its capacity. A building's new production rate starts at its actual construction completion timestamp, not when the player clicks Upgrade.

Only one construction job may run in this milestone. The cost is deducted once when the job starts. A due job is settled idempotently and removed from the queue after the level change.

## Local development

Requirements:
- Node.js 22.12 or newer (the project uses Vite 7).
- Rust stable and Microsoft C++ Build Tools for Windows desktop packaging.
- Microsoft Edge WebView2 Runtime (preinstalled on supported modern Windows versions).

Commands:

```bash
npm install
npm test
npm run dev
npm run build
npm run desktop:dev
npm run desktop:build
```

`npm run dev` runs the browser version locally. `npm run desktop:dev` opens the Tauri desktop shell. `npm run desktop:build` creates a Windows NSIS installer when run on a correctly provisioned Windows build machine.

## Save behavior

The browser/WebView save uses two local storage keys: current save and last known-good backup. Each save is validated before writing. The old valid current save is copied to the backup before the new current value is written. If the current value is corrupt, startup tries the backup. An unknown schema version is rejected rather than silently rewritten.

The save directory is owned by the application runtime, not the installer. No updater exists in this milestone; later update work must preserve this storage boundary.

## Verification boundary

The Node test suite covers production math, fractional remainder, capacity, upgrade costs, one-queue behavior, completion ordering, exactly-once completion, clock rollback, offline catch-up cap, save validation and backup recovery.

A passing web build does not prove that the Tauri installer runs on the target laptop. The Windows GitHub Actions job must produce an installer artifact, and the packaged app still needs a cold-start/offline test on the actual 4 GB RAM Windows machine before this technology choice is marked approved.
