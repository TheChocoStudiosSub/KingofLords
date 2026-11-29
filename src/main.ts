import { BUILDINGS, RESOURCE_META, createNewGame, findBuilding, formatDuration, formatResourceAmount, getProductionRates } from "./domain/definitions.ts";
import { getUpgradeQuote, beginUpgrade } from "./domain/construction.ts";
import { advanceTime } from "./domain/simulation.ts";
import type { GameState, ResourceId } from "./domain/model.ts";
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
    const candidate = window.localStorage;
    const probe = "kingoflords.storage-probe";
    candidate.setItem(probe, "1"); candidate.removeItem(probe);
    return { storage: candidate, persistent: true };
  } catch { return { storage: new VolatileMemoryStorage(), persistent: false }; }
}

const storageResult = acquireStorage();
const storage = storageResult.storage;
const now = Date.now();
const loaded = loadGame(storage);
let state: GameState;
let selectedBuildingId = "building-keep";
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
  else if (catchup.offlineMs > 60_000) showNotice(`Kerajaan berjalan selama ${(catchup.offlineMs / 3_600_000).toFixed(1)} jam saat ditinggalkan.`);
  if (catchup.clockRollback) showNotice("Jam perangkat mundur. Simulasi ditahan untuk menjaga data tetap aman.");
  if (catchup.catchupCapped) showNotice("Progres offline dibatasi hingga 7 hari untuk sesi pemulihan ini.");
  if (catchup.completedBuildingNames.length > 0) showNotice(`${catchup.completedBuildingNames.join(", ")} selesai dibangun saat kamu pergi.`);
} else {
  state = createNewGame(now);
  if (loaded.kind === "invalid") showNotice(loaded.message);
}
if (!storageResult.persistent) showNotice("Penyimpanan permanen tidak tersedia. Progres hanya tersimpan selama aplikasi terbuka.");

const renderer = new CityRenderer({ canvas: elements.canvas!, onSelectBuilding: (buildingId) => { selectedBuildingId = buildingId; render(); } });
function renderResources(): void {
  const rates = getProductionRates(state);
  elements.resourceStrip!.innerHTML = (Object.keys(RESOURCE_META) as ResourceId[]).map((resource) => {
    const meta = RESOURCE_META[resource];
    return `<div class="resource-item" title="${meta.label}: ${formatResourceAmount(state.resources[resource])} / ${formatResourceAmount(state.capacities[resource])}"><span class="resource-symbol" style="--resource-color:${meta.color}">${meta.symbol}</span><span class="resource-values"><strong>${formatResourceAmount(state.resources[resource])}</strong><small>+${formatResourceAmount(rates[resource])}/j</small></span></div>`;
  }).join("");
}
function renderBuildingPanel(): void {
  const building = findBuilding(state, selectedBuildingId) ?? state.buildings[0]!;
  const definition = BUILDINGS[building.definitionId];
  const quote = getUpgradeQuote(state, building.id);
  elements.buildingEmblem!.textContent = definition.symbol;
  elements.buildingEmblem!.style.setProperty("--emblem-color", definition.color);
  elements.buildingName!.textContent = definition.name;
  elements.buildingCategory!.textContent = definition.category;
  elements.buildingDescription!.textContent = definition.description;
  elements.buildingLevel!.textContent = `${building.level} / ${definition.maxLevel}`;
  elements.buildingLevelFill!.style.width = `${(building.level / definition.maxLevel) * 100}%`;
  elements.keepLevel!.textContent = `LV. ${state.buildings.find((item) => item.definitionId === "keep")?.level ?? 1}`;
  if (!quote) {
    elements.upgradePreview!.innerHTML = `<div class="max-level-note">LEVEL MAKSIMUM TERCAPAI</div>`;
    elements.upgradeButton!.disabled = true;
    elements.upgradeButton!.innerHTML = `MAXIMUM LEVEL <span>✓</span>`;
    elements.actionNote!.textContent = "Bangunan ini sudah berada di level tertinggi untuk milestone saat ini.";
    return;
  }
  const costRows = Object.entries(quote.cost) as [ResourceId, number][];
  elements.upgradePreview!.innerHTML = `<div class="next-level"><span>LEVEL BERIKUTNYA</span><strong>LV. ${quote.targetLevel}</strong></div><div class="cost-grid">${costRows.map(([resource, amount]) => {
    const meta = RESOURCE_META[resource]; const affordable = state.resources[resource] >= amount;
    return `<div class="cost-item ${affordable ? "affordable" : "unaffordable"}"><span style="--resource-color:${meta.color}">${meta.symbol}</span><div><small>${meta.label}</small><strong>${formatResourceAmount(amount)}</strong></div></div>`;
  }).join("")}</div><div class="duration-line"><span>WAKTU KONSTRUKSI</span><strong>${formatDuration(quote.durationMs)}</strong></div>`;
  const hasQueue = state.construction !== null;
  const canAfford = costRows.every(([resource, amount]) => state.resources[resource] >= amount);
  elements.upgradeButton!.disabled = hasQueue || !canAfford;
  elements.upgradeButton!.innerHTML = hasQueue ? `QUEUE OCCUPIED <span>⌛</span>` : `UPGRADE TO LV. ${quote.targetLevel} <span>↗</span>`;
  elements.actionNote!.textContent = hasQueue ? "Selesaikan proyek yang berjalan sebelum memulai upgrade." : canAfford ? "Biaya dibayar sekali saat konstruksi dimulai." : "Resource belum cukup. Tingkatkan produksi atau tunggu hingga terkumpul.";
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
  const definition = BUILDINGS[building.definitionId];
  const remainingMs = Math.max(0, job.completesAt - Date.now());
  const progress = Math.min(100, Math.max(0, ((job.durationMs - remainingMs) / job.durationMs) * 100));
  elements.constructionContent!.className = "construction-active";
  elements.constructionContent!.innerHTML = `<div class="construction-main"><div class="construction-emblem" style="--emblem-color:${definition.color}">${definition.symbol}</div><div><strong>${definition.name} <span>LV. ${job.targetLevel}</span></strong><small>Upgrade sedang berlangsung</small></div><b class="construction-countdown">${formatDuration(remainingMs)}</b></div><div class="construction-track"><span style="width:${progress}%"></span></div><div class="construction-foot"><span>${Math.floor(progress)}% SELESAI</span><span>SELESAI ${new Date(job.completesAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</span></div>`;
}
function renderEconomy(): void {
  const rates = getProductionRates(state);
  elements.economyReport!.innerHTML = (Object.keys(RESOURCE_META) as ResourceId[]).map((resource) => {
    const meta = RESOURCE_META[resource];
    const percent = Math.min(100, (state.resources[resource] / state.capacities[resource]) * 100);
    return `<div class="economy-row"><div class="economy-row-label"><span style="--resource-color:${meta.color}">${meta.symbol}</span><strong>${meta.label}</strong><small>+${formatResourceAmount(rates[resource])}/jam</small></div><div class="economy-track"><span style="width:${percent}%"></span></div><small class="economy-capacity">${Math.round(percent)}%</small></div>`;
  }).join("");
}
function render(): void {
  renderer.setState(state, selectedBuildingId);
  renderResources(); renderBuildingPanel(); renderConstruction(); renderEconomy();
  const lastSavedAt = state.lastSavedAt;
  elements.lastSaved!.textContent = lastSavedAt > 0 ? `Save ${new Date(lastSavedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}` : "Belum disimpan";
}
function persist(showMessage = false): void {
  try { state = saveGame(state, storage, Date.now()); if (showMessage) showNotice("Progres kerajaan berhasil disimpan."); render(); }
  catch (error) { showNotice(error instanceof Error ? error.message : "Gagal menyimpan progres."); }
}
function tick(): void {
  const result = advanceTime(state, Date.now()); state = result.state;
  if (result.completedBuildingNames.length > 0) { showNotice(`${result.completedBuildingNames.join(", ")} selesai di-upgrade.`); persist(); }
  render();
}
elements.upgradeButton!.addEventListener("click", () => {
  const actionTime = Date.now();
  const settled = advanceTime(state, actionTime); state = settled.state;
  const result = beginUpgrade(state, selectedBuildingId, actionTime);
  if (!result.ok) { showNotice(result.reason); render(); return; }
  state = result.state; persist();
  showNotice(`${BUILDINGS[findBuilding(state, selectedBuildingId)!.definitionId].name} mulai di-upgrade.`);
});
elements.saveButton!.addEventListener("click", () => persist(true));
window.addEventListener("beforeunload", () => { try { state = saveGame(state, storage, Date.now()); } catch { /* Preserve the last valid save. */ } });
render();
try { state = saveGame(state, storage, Date.now()); }
catch (error) { showNotice(error instanceof Error ? error.message : "Penyimpanan browser tidak tersedia."); }
window.setInterval(tick, 1000);
window.setInterval(() => persist(), 10_000);
