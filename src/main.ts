import {
  BUILDINGS, RESOURCE_META, RESEARCH, TROOPS, createNewGame, findBuilding, formatDuration,
  formatResourceAmount, getBuildingLevel, getProductionRates, getTrainingBatchCapacity,
} from "./domain/definitions.ts";
import { getUpgradeQuote, beginUpgrade } from "./domain/construction.ts";
import { getResearchQuote, beginResearch } from "./domain/research.ts";
import { getTrainingQuote, beginTraining } from "./domain/troops.ts";
import { FORMATIONS, PRACTICE_DEFENDER, resolveBattle } from "./domain/battle.ts";
import { advanceTime } from "./domain/simulation.ts";
import { RESEARCH_IDS, TROOP_IDS, type BattleMode, type FormationId, type GameState, type ResearchId, type ResourceId, type RivalKingdom, type TroopCounts, type TroopId } from "./domain/model.ts";
import { loadGame, saveGame, type SaveStorage } from "./infrastructure/save.ts";
import { CityRenderer } from "./render/cityRenderer.ts";

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) throw new Error("Root aplikasi tidak ditemukan.");
const elements = {
  canvas: document.querySelector<HTMLCanvasElement>("#city-canvas"),
  resourceStrip: document.querySelector<HTMLDivElement>("#resource-strip"),
  keepLevel: document.querySelector<HTMLElement>("#keep-level"),
  buildingEmblem: document.querySelector<HTMLElement>("#building-emblem"),
  buildingName: document.querySelector<HTMLElement>("#building-name"),
  buildingCategory: document.querySelector<HTMLElement>("#building-category"),
  buildingDescription: document.querySelector<HTMLElement>("#building-description"),
  buildingLevel: document.querySelector<HTMLElement>("#building-level"),
  buildingLevelFill: document.querySelector<HTMLElement>("#building-level-fill"),
  upgradePreview: document.querySelector<HTMLDivElement>("#upgrade-preview"),
  upgradeButton: document.querySelector<HTMLButtonElement>("#upgrade-button"),
  actionNote: document.querySelector<HTMLElement>("#action-note"),
  queueCount: document.querySelector<HTMLElement>("#queue-count"),
  constructionContent: document.querySelector<HTMLDivElement>("#construction-content"),
  economyReport: document.querySelector<HTMLDivElement>("#economy-report"),
  saveButton: document.querySelector<HTMLButtonElement>("#save-button"),
  lastSaved: document.querySelector<HTMLElement>("#last-saved"),
  notice: document.querySelector<HTMLElement>("#notice"),
  panelTabs: document.querySelector<HTMLElement>("#panel-tabs"),
  cityView: document.querySelector<HTMLElement>("#city-view"),
  researchView: document.querySelector<HTMLElement>("#research-view"),
  armyView: document.querySelector<HTMLElement>("#army-view"),
  battleView: document.querySelector<HTMLElement>("#battle-view"),
  rivalsView: document.querySelector<HTMLElement>("#rivals-view"),
};
for (const [name, element] of Object.entries(elements)) if (!element) throw new Error(`Elemen UI hilang: ${name}`);

class VolatileMemoryStorage implements SaveStorage {
  private readonly values = new Map<string, string>();
  getItem(key: string): string | null { return this.values.get(key) ?? null; }
  setItem(key: string, value: string): void { this.values.set(key, value); }
  removeItem(key: string): void { this.values.delete(key); }
}
function acquireStorage(): { storage: SaveStorage; persistent: boolean } {
  try {
    const candidate = window.localStorage, probe = "kingoflords.storage-probe";
    candidate.setItem(probe, "1"); candidate.removeItem(probe);
    return { storage: candidate, persistent: true };
  } catch { return { storage: new VolatileMemoryStorage(), persistent: false }; }
}
const storageResult = acquireStorage(), storage = storageResult.storage, now = Date.now();
const loaded = loadGame(storage);
let state: GameState;
let selectedBuildingId = "building-keep";
let activeTab: "city" | "research" | "army" | "battle" | "world" = "city";
let selectedFormation: FormationId = "balanced-line";
let battleMode: BattleMode = "drill";
let selectedTroopId: TroopId = "infantry";
let trainingQuantity = 10;
let noticeTimer = 0;

function showNotice(message: string): void {
  elements.notice!.textContent = message;
  if (noticeTimer) window.clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => { elements.notice!.textContent = "Simulasi lokal aktif."; }, 6500);
}
if (loaded.kind === "current" || loaded.kind === "backup") {
  const catchup = advanceTime(loaded.state, now);
  state = catchup.state;
  if (loaded.kind === "backup") showNotice(loaded.message);
  else if (loaded.migrated) showNotice("Data kerajaan lama berhasil diperbarui ke format save terbaru.");
  else if (catchup.offlineMs > 60_000) showNotice(`Kerajaan berjalan selama ${(catchup.offlineMs / 3_600_000).toFixed(1)} jam saat ditinggalkan.`);
  if (catchup.clockRollback) showNotice("Jam perangkat mundur. Simulasi ditahan untuk menjaga data tetap aman.");
  if (catchup.catchupCapped) showNotice("Progres offline dibatasi hingga 7 hari untuk sesi pemulihan ini.");
  const completed = [...catchup.completedBuildingNames, ...catchup.completedResearchNames, ...catchup.completedTrainingNames];
  if (completed.length > 0) showNotice(`${completed.join(", ")} selesai saat kamu pergi.`);
} else {
  state = createNewGame(now);
  if (loaded.kind === "invalid") showNotice(loaded.message);
}
if (!storageResult.persistent) showNotice("Penyimpanan permanen tidak tersedia. Progres hanya tersimpan selama aplikasi terbuka.");

const renderer = new CityRenderer({
  canvas: elements.canvas!,
  onSelectBuilding: (buildingId) => { selectedBuildingId = buildingId; activeTab = "city"; render(); },
});

function renderResources(): void {
  const rates = getProductionRates(state);
  elements.resourceStrip!.innerHTML = (Object.keys(RESOURCE_META) as ResourceId[]).map((resource) => {
    const meta = RESOURCE_META[resource];
    return `<div class="resource-item" title="${meta.label}: ${formatResourceAmount(state.resources[resource])} / ${formatResourceAmount(state.capacities[resource])}"><span class="resource-symbol" style="--resource-color:${meta.color}">${meta.symbol}</span><span class="resource-values"><strong>${formatResourceAmount(state.resources[resource])}</strong><small>+${formatResourceAmount(rates[resource])}/j</small></span></div>`;
  }).join("");
}
function renderCostItems(cost: Partial<Record<ResourceId, number>>): string {
  return (Object.entries(cost) as [ResourceId, number][]).map(([resource, amount]) => {
    const meta = RESOURCE_META[resource], affordable = state.resources[resource] >= amount;
    return `<div class="cost-item ${affordable ? "affordable" : "unaffordable"}"><span style="--resource-color:${meta.color}">${meta.symbol}</span><div><small>${meta.label}</small><strong>${formatResourceAmount(amount)}</strong></div></div>`;
  }).join("");
}
function renderBuildingPanel(): void {
  const building = findBuilding(state, selectedBuildingId) ?? state.buildings[0]!;
  const definition = BUILDINGS[building.definitionId], quote = getUpgradeQuote(state, building.id);
  elements.buildingEmblem!.textContent = definition.symbol;
  elements.buildingEmblem!.style.setProperty("--emblem-color", definition.color);
  elements.buildingName!.textContent = definition.name;
  elements.buildingCategory!.textContent = definition.category;
  elements.buildingDescription!.textContent = definition.description;
  elements.buildingLevel!.textContent = `${building.level} / ${definition.maxLevel}`;
  elements.buildingLevelFill!.style.width = `${(building.level / definition.maxLevel) * 100}%`;
  elements.keepLevel!.textContent = `LV. ${getBuildingLevel(state, "keep")}`;
  if (!quote) {
    elements.upgradePreview!.innerHTML = `<div class="max-level-note">LEVEL MAKSIMUM TERCAPAI</div>`;
    elements.upgradeButton!.disabled = true;
    elements.upgradeButton!.innerHTML = `MAXIMUM LEVEL <span>✓</span>`;
    elements.actionNote!.textContent = "Bangunan ini sudah berada di level tertinggi untuk milestone saat ini.";
    return;
  }
  const canAfford = Object.entries(quote.cost).every(([resource, amount]) => state.resources[resource as ResourceId] >= (amount ?? 0));
  const hasQueue = state.construction !== null;
  elements.upgradePreview!.innerHTML = `<div class="next-level"><span>LEVEL BERIKUTNYA</span><strong>LV. ${quote.targetLevel}</strong></div><div class="cost-grid">${renderCostItems(quote.cost)}</div><div class="duration-line"><span>WAKTU KONSTRUKSI</span><strong>${formatDuration(quote.durationMs)}</strong></div>`;
  elements.upgradeButton!.disabled = hasQueue || !canAfford;
  elements.upgradeButton!.innerHTML = hasQueue ? `QUEUE OCCUPIED <span>⌛</span>` : `UPGRADE TO LV. ${quote.targetLevel} <span>↗</span>`;
  elements.actionNote!.textContent = hasQueue ? "Selesaikan proyek konstruksi yang berjalan sebelum memulai upgrade berikutnya." : canAfford ? "Biaya dibayar sekali saat konstruksi dimulai." : "Resource belum cukup. Tingkatkan produksi atau tunggu hingga terkumpul.";
}
function renderConstruction(): void {
  const job = state.construction;
  elements.queueCount!.textContent = job ? "1 / 1" : "0 / 1";
  if (!job) {
    elements.constructionContent!.className = "construction-empty";
    elements.constructionContent!.innerHTML = `<div class="empty-icon">⌂</div><strong>Belum ada proyek</strong><span>Pilih bangunan lalu mulai upgrade.</span>`;
    return;
  }
  const building = state.buildings.find((item) => item.id === job.buildingId);
  if (!building) return;
  const definition = BUILDINGS[building.definitionId], remainingMs = Math.max(0, job.completesAt - Date.now());
  const progress = Math.min(100, Math.max(0, ((job.durationMs - remainingMs) / job.durationMs) * 100));
  elements.constructionContent!.className = "construction-active";
  elements.constructionContent!.innerHTML = `<div class="construction-main"><div class="construction-emblem" style="--emblem-color:${definition.color}">${definition.symbol}</div><div><strong>${definition.name} <span>LV. ${job.targetLevel}</span></strong><small>Upgrade sedang berlangsung</small></div><b class="construction-countdown">${formatDuration(remainingMs)}</b></div><div class="construction-track"><span style="width:${progress}%"></span></div><div class="construction-foot"><span>${Math.floor(progress)}% SELESAI</span><span>SELESAI ${new Date(job.completesAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</span></div>`;
}
function renderEconomy(): void {
  const rates = getProductionRates(state);
  elements.economyReport!.innerHTML = (Object.keys(RESOURCE_META) as ResourceId[]).map((resource) => {
    const meta = RESOURCE_META[resource], percent = Math.min(100, (state.resources[resource] / state.capacities[resource]) * 100);
    return `<div class="economy-row"><div class="economy-row-label"><span style="--resource-color:${meta.color}">${meta.symbol}</span><strong>${meta.label}</strong><small>+${formatResourceAmount(rates[resource])}/jam</small></div><div class="economy-track"><span style="width:${percent}%"></span></div><small class="economy-capacity">${Math.round(percent)}%</small></div>`;
  }).join("");
}
function renderJobProgress(job: { startedAt: number; completesAt: number; durationMs: number }, title: string, subtitle: string, symbol: string, color: string): string {
  const remaining = Math.max(0, job.completesAt - Date.now());
  const progress = Math.min(100, Math.max(0, ((job.durationMs - remaining) / job.durationMs) * 100));
  return `<div class="job-card"><div class="job-main"><div class="job-emblem" style="--emblem-color:${color}">${symbol}</div><div class="job-copy"><strong>${title}</strong><small>${subtitle}</small></div><b class="job-countdown">${formatDuration(remaining)}</b></div><div class="job-track"><span style="width:${progress}%"></span></div><div class="job-foot"><span>${Math.floor(progress)}% SELESAI</span><span>${new Date(job.completesAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</span></div></div>`;
}
function renderResearch(): void {
  const academyLevel = getBuildingLevel(state, "academy"), activeJob = state.researchJob;
  const queue = activeJob
    ? renderJobProgress(activeJob, RESEARCH[activeJob.researchId].name, `Riset level ${activeJob.targetLevel}`, "R", "#9888c1")
    : `<div class="empty-queue"><span>⌘</span><strong>Antrean riset kosong</strong><small>Mulai riset dari daftar di bawah.</small></div>`;
  const cards = RESEARCH_IDS.map((id: ResearchId) => {
    const definition = RESEARCH[id], level = state.researchLevels[id], quote = getResearchQuote(state, id);
    const locked = academyLevel < definition.requiredAcademyLevel, completed = level >= definition.maxLevel;
    const canAfford = quote !== null && Object.entries(quote.cost).every(([resource, amount]) => state.resources[resource as ResourceId] >= (amount ?? 0));
    const buttonDisabled = activeJob !== null || locked || completed || !quote || !canAfford;
    const buttonText = completed ? "MAX LEVEL" : locked ? `BUTUH ACADEMY LV. ${definition.requiredAcademyLevel}` : activeJob ? "QUEUE OCCUPIED" : canAfford ? `MULAI RISET LV. ${quote!.targetLevel}` : "RESOURCE KURANG";
    const effectText = definition.productionResource
      ? `+${definition.productionBonusPercent}% ${RESOURCE_META[definition.productionResource].label.toLowerCase()} production / level`
      : `+${definition.trainingSpeedBonusPercent}% training speed / level`;
    return `<article class="research-node ${locked ? "locked" : ""}"><div class="node-header"><span class="node-level">LV. ${level} / ${definition.maxLevel}</span><span class="node-category">${definition.category}</span></div><h3>${definition.name}</h3><p>${definition.description}</p><div class="node-effect">${effectText}</div>${quote ? `<div class="cost-grid research-cost">${renderCostItems(quote.cost)}</div><div class="node-duration"><span>DURASI</span><strong>${formatDuration(quote.durationMs)}</strong></div>` : `<div class="node-locked-note">${completed ? "Riset sudah mencapai level maksimum." : `Bangun Academy hingga level ${definition.requiredAcademyLevel} untuk membuka riset ini.`}</div>`}<button class="secondary-action" type="button" data-start-research="${id}" ${buttonDisabled ? "disabled" : ""}>${buttonText}<span>↗</span></button></article>`;
  }).join("");
  elements.researchView!.innerHTML = `<section class="selection-card feature-section"><div class="section-label">ACADEMY · RESEARCH TREE</div><div class="feature-heading"><div><h2>Knowledge & Doctrine</h2><p>Academy level ${academyLevel} · satu antrean riset aktif</p></div><span class="feature-badge">LOCAL RESEARCH</span></div><div class="queue-panel"><div class="section-label">RESEARCH QUEUE</div>${queue}</div><div class="section-label research-list-label">AVAILABLE RESEARCH</div><div class="research-list">${cards}</div></section>`;
}
function renderArmy(): void {
  const capacity = getTrainingBatchCapacity(state), job = state.trainingJob;
  const troopCards = TROOP_IDS.map((id: TroopId) => {
    const definition = TROOPS[id];
    return `<div class="troop-count-card"><span class="troop-mark">${definition.symbol}</span><div><strong>${definition.name}</strong><small>${definition.category}</small></div><b>${formatResourceAmount(state.troops[id])}</b></div>`;
  }).join("");
  const quote = getTrainingQuote(state, selectedTroopId, trainingQuantity);
  const canAfford = quote !== null && Object.entries(quote.cost).every(([resource, amount]) => state.resources[resource as ResourceId] >= (amount ?? 0));
  const disabled = job !== null || capacity < 1 || !quote || !canAfford;
  const trainingQueue = job
    ? renderJobProgress(job, `${TROOPS[job.troopId].name} × ${job.quantity}`, "Training in progress", TROOPS[job.troopId].symbol, "#b87963")
    : `<div class="empty-queue"><span>⚔</span><strong>Belum ada pelatihan</strong><small>Pilih jenis pasukan dan jumlah unit.</small></div>`;
  const resourceMarkup = quote ? `<div class="cost-grid training-cost">${renderCostItems(quote.cost)}</div>` : `<div class="node-locked-note">${capacity < 1 ? "Barracks belum tersedia." : "Jumlah melewati kapasitas batch atau batas inventori."}</div>`;
  elements.armyView!.innerHTML = `<section class="selection-card feature-section"><div class="section-label">BARRACKS · TROOP TRAINING</div><div class="feature-heading"><div><h2>Army Muster</h2><p>Batch capacity: ${capacity} units · one training queue</p></div><span class="feature-badge">LOCAL GARRISON</span></div><div class="troop-roster">${troopCards}</div><div class="queue-panel"><div class="section-label">TRAINING QUEUE</div>${trainingQueue}</div><div class="divider"></div><div class="section-label">TRAIN NEW UNITS</div><div class="training-controls"><label>UNIT TYPE<select id="troop-select">${TROOP_IDS.map((id) => `<option value="${id}" ${id === selectedTroopId ? "selected" : ""}>${TROOPS[id].name} · ${TROOPS[id].category}</option>`).join("")}</select></label><label>QUANTITY<input id="training-quantity" type="number" min="1" max="${capacity}" step="1" value="${trainingQuantity}" /></label></div><div class="training-quote"><div class="duration-line"><span>TRAINING TIME</span><strong>${quote ? formatDuration(quote.durationMs) : "—"}</strong></div>${resourceMarkup}</div><button class="primary-button training-button" type="button" id="start-training" ${disabled ? "disabled" : ""}>${job ? "QUEUE OCCUPIED" : !canAfford ? "RESOURCE KURANG" : "TRAIN TROOPS"}<span>⚔</span></button><p class="action-note">Military Doctrine mengurangi durasi batch baru. Pasukan masuk ke roster setelah pelatihan selesai.</p></section>`;
}
function sumTroops(counts: TroopCounts): number {
  return TROOP_IDS.reduce((sum, id) => sum + counts[id], 0);
}
function renderBattle(): void {
  const available = sumTroops(state.troops);
  const wounded = sumTroops(state.woundedTroops);
  const formation = FORMATIONS[selectedFormation];
  const formationOptions = Object.values(FORMATIONS).map(item =>
    `<option value="${item.id}" ${item.id === selectedFormation ? "selected" : ""}>${item.name}</option>`
  ).join("");
  const troopRows = TROOP_IDS.map(id => `
    <div class="battle-roster-row">
      <span class="troop-mark">${TROOPS[id].symbol}</span>
      <strong>${TROOPS[id].name}</strong>
      <span>READY <b>${formatResourceAmount(state.troops[id])}</b></span>
      <span>WOUNDED <b>${formatResourceAmount(state.woundedTroops[id])}</b></span>
    </div>`
  ).join("");
  const defenderCounts = PRACTICE_DEFENDER;
  const defenderRows = TROOP_IDS.map(id => `<span>${TROOPS[id].name} <b>${defenderCounts[id]}</b></span>`).join("");
  let reportMarkup = `<div class="empty-queue battle-empty"><span>⚔</span><strong>Belum ada laporan pertempuran</strong><small>Siapkan pasukan lalu jalankan drill pertama.</small></div>`;
  const report = state.battleReports[state.battleReports.length - 1];
  if (report) {
    const winner = report.winner === "attacker" ? "KEMENANGAN" : report.winner === "defender" ? "KEKALAHAN" : "SERI";
    const winnerClass = report.winner === "attacker" ? "victory" : report.winner === "defender" ? "defeat" : "draw";
    const rows = TROOP_IDS.map(id => {
      const side = report.attacker;
      const simulated = side.simulatedWounded[id] + side.simulatedDead[id];
      return `<tr><td>${TROOPS[id].name}</td><td>${side.initial[id]}</td><td>${simulated}</td><td>${side.settledWounded[id]}</td><td>${side.settledDead[id]}</td></tr>`;
    }).join("");
    const settlementNote = report.mode === "drill"
      ? "DRILL: seluruh pasukan asli dikembalikan. Korban pada tabel hanya simulasi, tidak mengurangi roster."
      : "FIELD: korban luka masuk reserve dan tidak dapat dikirim ulang. Sebagian korban gugur permanen; kelebihan di atas kapasitas reserve juga menjadi kehilangan. Pemulihan menunggu fitur Infirmary.";
    reportMarkup = `
      <div class="battle-report-card">
        <div class="report-topline"><span class="section-label">BATTLE REPORT · ${report.id}</span><span class="report-mode">${report.mode === "drill" ? "SAFE DRILL" : "FIELD SKIRMISH"}</span></div>
        <div class="report-formation">${FORMATIONS[report.formation].name} vs ${FORMATIONS[report.defenderFormation].name}<small>SEED ${report.seed}</small></div>
        <div class="report-result ${winnerClass}"><strong>${winner}</strong><span>${report.rounds} ronde · ${new Date(report.occurredAt).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}</span></div>
        <div class="report-metrics">
          <div><small>DAMAGE DIBERIKAN</small><strong>${formatResourceAmount(report.attackerDamage)}</strong></div>
          <div><small>DAMAGE DITERIMA</small><strong>${formatResourceAmount(report.defenderDamage)}</strong></div>
          <div><small>SURVIVOR SIMULASI</small><strong>${formatResourceAmount(sumTroops(report.attacker.survivors))}</strong></div>
          <div><small>WOUNDED AKTUAL</small><strong>${formatResourceAmount(sumTroops(report.attacker.settledWounded))}</strong></div>
        </div>
        <div class="report-table-wrap"><table class="report-table"><thead><tr><th>UNIT</th><th>KIRIM</th><th>SIM. LOSS</th><th>WOUND</th><th>DEAD</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="report-settlement-note">${settlementNote}</p>
        <div class="battle-timeline">${report.timeline.map(line => `<p>${line}</p>`).join("")}</div>
      </div>`;
  }
  elements.battleView!.innerHTML = `
    <section class="selection-card feature-section">
      <div class="section-label">TACTICAL COMMAND · BATTLE ENGINE</div>
      <div class="feature-heading"><div><h2>Battle Command</h2><p>Simulasi lokal deterministik · tanpa koneksi server</p></div><span class="feature-badge">RULESET 0.1</span></div>
      <div class="battle-overview">
        <div><small>READY ARMY</small><strong>${formatResourceAmount(available)}</strong></div>
        <div><small>WOUNDED RESERVE</small><strong>${formatResourceAmount(wounded)}</strong></div>
        <div><small>REPORTS SAVED</small><strong>${state.battleReports.length}</strong></div>
      </div>
      <div class="section-label battle-subhead">YOUR FORMATION</div>
      <div class="training-controls battle-controls">
        <label>FORMATION<select id="battle-formation">${formationOptions}</select></label>
        <label>BATTLE MODE<select id="battle-mode"><option value="drill" ${battleMode === "drill" ? "selected" : ""}>Safe Drill</option><option value="field" ${battleMode === "field" ? "selected" : ""}>Field Skirmish</option></select></label>
      </div>
      <div class="formation-description"><strong>${formation.name}</strong><span>${formation.description}</span></div>
      <div class="formation-slots">${TROOP_IDS.map(id => `<div><small>${formation.slots[id].rank.toUpperCase()}</small><b>${TROOPS[id].name}</b></div>`).join("")}</div>
      <div class="section-label battle-subhead">READY GARRISON</div>
      <div class="battle-roster">${troopRows}</div>
      <div class="section-label battle-subhead">AI OPPONENT · SCOUT REPORT</div>
      <div class="enemy-roster">${defenderRows}</div>
      <p class="action-note">${battleMode === "drill" ? "Mode drill aman. Semua pasukan ready dikirim untuk simulasi; hasilnya tidak mengurangi roster asli." : "Semua pasukan ready dikirim. Field skirmish berisiko: wounded belum bisa dipulihkan sampai fitur Infirmary tersedia."}</p>
      <button class="primary-button battle-launch" id="start-battle" type="button" ${available < 1 ? "disabled" : ""}>START BATTLE <span>⚔</span></button>
    </section>
    <section class="selection-card feature-section battle-report-section">
      <div class="section-label">AFTER ACTION REPORT</div>
      ${reportMarkup}
    </section>`;
}
const RIVAL_ARCHETYPE_LABELS: Record<RivalKingdom["archetype"], string> = {
  balanced: "Seimbang",
  warlord: "Militeris",
  scholar: "Cendekiawan",
  sentinel: "Defensif",
};
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character] ?? character);
}
function renderRivals(): void {
  const cards = state.rivals.map((rival) => {
    const keepLevel = rival.buildings.find((building) => building.definitionId === "keep")?.level ?? 1;
    const army = sumTroops(rival.troops);
    const wounded = sumTroops(rival.woundedTroops);
    const activeQueues = [
      rival.construction ? `Konstruksi: ${BUILDINGS[rival.buildings.find(item => item.id === rival.construction!.buildingId)!.definitionId].name} Lv. ${rival.construction.targetLevel}` : "Konstruksi kosong",
      rival.researchJob ? `Riset: ${RESEARCH[rival.researchJob.researchId].name}` : "Riset kosong",
      rival.trainingJob ? `Latihan: ${rival.trainingJob.quantity} ${TROOPS[rival.trainingJob.troopId].name}` : "Latihan kosong",
    ];
    const resources = (["food", "timber", "stone", "iron", "gold"] as const).map((id) =>
      `<span style="--resource-color:${RESOURCE_META[id].color}"><i>${RESOURCE_META[id].symbol}</i><b>${formatResourceAmount(rival.resources[id])}</b></span>`,
    ).join("");
    const activity = rival.activityLog.slice(-4).reverse().map((entry) =>
      `<li><time>${new Date(entry.occurredAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</time><span>${escapeHtml(entry.text)}</span></li>`,
    ).join("");
    return `
      <article class="rival-card">
        <div class="rival-card-head">
          <div><span class="section-label">${RIVAL_ARCHETYPE_LABELS[rival.archetype]} · KERAJAAN AI</span><h3>${escapeHtml(rival.name)}</h3><p>${escapeHtml(rival.ruler)}</p></div>
          <div class="rival-keep"><small>KEEP</small><strong>LV. ${keepLevel}</strong></div>
        </div>
        <p class="rival-motto">“${escapeHtml(rival.motto)}”</p>
        <div class="rival-stat-grid">
          <div><small>ARMY READY</small><strong>${formatResourceAmount(army)}</strong></div>
          <div><small>WOUNDED</small><strong>${formatResourceAmount(wounded)}</strong></div>
          <div><small>KEPUTUSAN</small><strong>${formatResourceAmount(rival.decisionSequence)}</strong></div>
        </div>
        <div class="rival-resource-row">${resources}</div>
        <div class="rival-queues">${activeQueues.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}</div>
        <div class="rival-activity-head"><span class="section-label">AKTIVITAS TERAKHIR</span><small>BERIKUTNYA ± ${formatDuration(Math.max(0, rival.nextThinkAt - Date.now()))}</small></div>
        <ol class="rival-activity-list">${activity || "<li><span>Belum ada aktivitas tercatat.</span></li>"}</ol>
      </article>`;
  }).join("");
  elements.rivalsView!.innerHTML = `
    <section class="selection-card feature-section rival-world-section">
      <div class="section-label">WORLD INTELLIGENCE · OFFLINE SIMULATION</div>
      <div class="feature-heading"><div><h2>Kerajaan Tetangga</h2><p>Empat penguasa AI membangun kota, mengembangkan riset, dan merekrut pasukan dengan ekonomi serta antrean mereka sendiri.</p></div><span class="feature-badge">SINGLE PLAYER</span></div>
      <div class="rival-world-note">Setiap penguasa punya doktrin, prioritas, dan jeda keputusan yang berbeda. Dunia tetap berkembang saat permainan ditinggalkan, mengikuti batas simulasi offline yang sama.</div>
      <div class="rival-grid">${cards}</div>
    </section>`;
}
function renderTabs(): void {
  elements.cityView!.hidden = activeTab !== "city";
  elements.researchView!.hidden = activeTab !== "research";
  elements.armyView!.hidden = activeTab !== "army";
  elements.battleView!.hidden = activeTab !== "battle";
  elements.rivalsView!.hidden = activeTab !== "world";
  for (const button of elements.panelTabs!.querySelectorAll<HTMLButtonElement>("[data-tab]")) {
    const active = button.dataset.tab === activeTab;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  }
}
function render(): void {
  renderer.setState(state, selectedBuildingId);
  renderTabs();
  renderResources();
  renderBuildingPanel();
  renderConstruction();
  renderEconomy();
  renderResearch();
  renderArmy();
  renderBattle();
  renderRivals();
  elements.lastSaved!.textContent = state.lastSavedAt > 0
    ? `Save ${new Date(state.lastSavedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`
    : "Belum disimpan";
}
function persist(showMessage = false): void {
  try {
    state = saveGame(state, storage, Date.now());
    if (showMessage) showNotice("Progres kerajaan berhasil disimpan.");
    render();
  } catch (error) { showNotice(error instanceof Error ? error.message : "Gagal menyimpan progres."); }
}
function settleBeforeAction(actionTime: number): void {
  const result = advanceTime(state, actionTime);
  state = result.state;
  const names = [...result.completedBuildingNames, ...result.completedResearchNames, ...result.completedTrainingNames];
  if (names.length > 0) showNotice(`${names.join(", ")} selesai.`);
}
function tick(): void {
  const result = advanceTime(state, Date.now());
  state = result.state;
  const names = [...result.completedBuildingNames, ...result.completedResearchNames, ...result.completedTrainingNames];
  if (names.length > 0) {
    showNotice(`${names.join(", ")} selesai.`);
    persist();
  } else render();
}

elements.panelTabs!.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest<HTMLButtonElement>("[data-tab]");
  if (!button || !["city", "research", "army", "battle", "world"].includes(button.dataset.tab ?? "")) return;
  activeTab = button.dataset.tab as "city" | "research" | "army" | "battle" | "world";
  render();
});
elements.upgradeButton!.addEventListener("click", () => {
  const actionTime = Date.now(); settleBeforeAction(actionTime);
  const result = beginUpgrade(state, selectedBuildingId, actionTime);
  if (!result.ok) { showNotice(result.reason); render(); return; }
  state = result.state; persist();
  showNotice(`${BUILDINGS[findBuilding(state, selectedBuildingId)!.definitionId].name} mulai di-upgrade.`);
});
elements.researchView!.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest<HTMLButtonElement>("[data-start-research]");
  const researchId = button?.dataset.startResearch as ResearchId | undefined;
  if (!researchId || !(RESEARCH_IDS as readonly string[]).includes(researchId)) return;
  const actionTime = Date.now(); settleBeforeAction(actionTime);
  const result = beginResearch(state, researchId, actionTime);
  if (!result.ok) { showNotice(result.reason); render(); return; }
  state = result.state; persist(); showNotice(`${RESEARCH[researchId].name} started.`);
});
elements.armyView!.addEventListener("change", (event) => {
  if (!(event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)) return;
  if (event.target.id === "troop-select" && (TROOP_IDS as readonly string[]).includes(event.target.value)) selectedTroopId = event.target.value as TroopId;
  if (event.target.id === "training-quantity") {
    const maximum = Math.max(1, getTrainingBatchCapacity(state));
    trainingQuantity = Math.min(maximum, Math.max(1, Math.floor(Number(event.target.value) || 1)));
  }
  render();
});
elements.armyView!.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest<HTMLButtonElement>("#start-training");
  if (!button) return;
  const actionTime = Date.now(); settleBeforeAction(actionTime);
  const result = beginTraining(state, selectedTroopId, trainingQuantity, actionTime);
  if (!result.ok) { showNotice(result.reason); render(); return; }
  state = result.state; persist(); showNotice(`Training ${trainingQuantity} ${TROOPS[selectedTroopId].name} started.`);
});
elements.battleView!.addEventListener("change", (event) => {
  if (!(event.target instanceof HTMLSelectElement)) return;
  if (event.target.id === "battle-formation" && event.target.value in FORMATIONS) selectedFormation = event.target.value as FormationId;
  if (event.target.id === "battle-mode" && (event.target.value === "drill" || event.target.value === "field")) battleMode = event.target.value;
  render();
});
elements.battleView!.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  if (!event.target.closest<HTMLButtonElement>("#start-battle")) return;
  const result = resolveBattle(state, selectedFormation, battleMode, Date.now());
  if (!result.ok) { showNotice(result.reason); render(); return; }
  state = result.state;
  persist();
  showNotice(result.report.winner === "attacker" ? "Pertempuran dimenangkan. Laporan disimpan." : "Pertempuran selesai. Periksa laporan hasil dan korban.");
});
elements.saveButton!.addEventListener("click", () => persist(true));
window.addEventListener("beforeunload", () => { try { state = saveGame(state, storage, Date.now()); } catch { /* Preserve the last valid save. */ } });
render();
try { state = saveGame(state, storage, Date.now()); render(); }
catch (error) { showNotice(error instanceof Error ? error.message : "Penyimpanan browser tidak tersedia."); }
window.setInterval(tick, 1000);
window.setInterval(() => persist(), 10_000);
