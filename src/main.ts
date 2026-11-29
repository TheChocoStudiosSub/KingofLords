import {
  BUILDINGS, RESOURCE_META, RESEARCH, TROOPS, createNewGame, findBuilding, formatDuration,
  formatResourceAmount, getBuildingLevel, getProductionRates, getTrainingBatchCapacity,
} from "./domain/definitions.ts";
import { getUpgradeQuote, beginUpgrade } from "./domain/construction.ts";
import { getResearchQuote, beginResearch } from "./domain/research.ts";
import { getTrainingQuote, beginTraining } from "./domain/troops.ts";
import { advanceTime } from "./domain/simulation.ts";
import { RESEARCH_IDS, TROOP_IDS, type GameState, type ResearchId, type ResourceId, type TroopId } from "./domain/model.ts";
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
let activeTab: "city" | "research" | "army" = "city";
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
function renderTabs(): void {
  elements.cityView!.hidden = activeTab !== "city";
  elements.researchView!.hidden = activeTab !== "research";
  elements.armyView!.hidden = activeTab !== "army";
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
  if (!button || !["city", "research", "army"].includes(button.dataset.tab ?? "")) return;
  activeTab = button.dataset.tab as "city" | "research" | "army";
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
elements.saveButton!.addEventListener("click", () => persist(true));
window.addEventListener("beforeunload", () => { try { state = saveGame(state, storage, Date.now()); } catch { /* Preserve the last valid save. */ } });
render();
try { state = saveGame(state, storage, Date.now()); render(); }
catch (error) { showNotice(error instanceof Error ? error.message : "Penyimpanan browser tidak tersedia."); }
window.setInterval(tick, 1000);
window.setInterval(() => persist(), 10_000);
