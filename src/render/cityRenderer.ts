import { BUILDINGS } from "../domain/definitions.ts";
import type { GameState } from "../domain/model.ts";

interface CityRendererOptions { canvas: HTMLCanvasElement; onSelectBuilding: (buildingId: string) => void; }

export class CityRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly onSelectBuilding: (buildingId: string) => void;
  private state: GameState | null = null;
  private selectedBuildingId = "building-keep";
  private width = 960;
  private height = 620;
  private resizeObserver: ResizeObserver;

  constructor(options: CityRendererOptions) {
    this.canvas = options.canvas;
    this.onSelectBuilding = options.onSelectBuilding;
    const context = this.canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Canvas 2D tidak tersedia pada perangkat ini.");
    this.context = context;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas);
    this.canvas.addEventListener("click", this.handleCanvasClick);
    this.resize();
  }
  setState(state: GameState, selectedBuildingId = this.selectedBuildingId): void {
    this.state = state; this.selectedBuildingId = selectedBuildingId; this.draw();
  }
  destroy(): void { this.resizeObserver.disconnect(); this.canvas.removeEventListener("click", this.handleCanvasClick); }

  private resize(): void {
    const bounds = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.width = Math.max(320, bounds.width); this.height = Math.max(280, bounds.height);
    this.canvas.width = Math.round(this.width * dpr); this.canvas.height = Math.round(this.height * dpr);
    this.context.setTransform(dpr, 0, 0, dpr, 0, 0); this.draw();
  }
  private draw(): void {
    const context = this.context, width = this.width, height = this.height;
    context.clearRect(0, 0, width, height);
    this.drawTerrain(context, width, height); this.drawRoads(context, width, height); this.drawDecorations(context, width, height);
    if (!this.state) return;
    for (const building of this.state.buildings) {
      const definition = BUILDINGS[building.definitionId];
      this.drawBuilding(context, definition.mapPosition.x * width, definition.mapPosition.y * height,
        definition.mapSize === "large" ? 1.15 : 1, definition.color, definition.symbol, definition.name,
        building.level, building.id === this.selectedBuildingId);
    }
  }
  private drawTerrain(context: CanvasRenderingContext2D, width: number, height: number): void {
    const gradient = context.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#344b3a"); gradient.addColorStop(0.52, "#263d32"); gradient.addColorStop(1, "#1d332d");
    context.fillStyle = gradient; context.fillRect(0, 0, width, height);
    const tileSize = 42;
    for (let y = 0; y < height; y += tileSize) for (let x = 0; x < width; x += tileSize) {
      const variant = ((x / tileSize) * 7 + (y / tileSize) * 11) % 5;
      context.fillStyle = variant === 0 ? "rgba(185, 190, 116, .035)" : "rgba(10, 24, 19, .035)";
      context.fillRect(x, y, tileSize, tileSize);
    }
    context.strokeStyle = "rgba(222, 202, 146, .075)"; context.lineWidth = 1;
    for (let x = 0; x <= width; x += tileSize) { context.beginPath(); context.moveTo(x, 0); context.lineTo(x, height); context.stroke(); }
    for (let y = 0; y <= height; y += tileSize) { context.beginPath(); context.moveTo(0, y); context.lineTo(width, y); context.stroke(); }
  }
  private drawRoads(context: CanvasRenderingContext2D, width: number, height: number): void {
    const road = (lineWidth: number, color: string) => {
      context.lineWidth = lineWidth; context.strokeStyle = color; context.lineCap = "round"; context.lineJoin = "round"; context.beginPath();
      context.moveTo(width * 0.5, height * 0.51); context.bezierCurveTo(width * 0.38, height * 0.4, width * 0.28, height * 0.36, width * 0.2, height * 0.3);
      context.moveTo(width * 0.5, height * 0.51); context.bezierCurveTo(width * 0.4, height * 0.57, width * 0.3, height * 0.63, width * 0.22, height * 0.66);
      context.moveTo(width * 0.5, height * 0.51); context.bezierCurveTo(width * 0.62, height * 0.42, width * 0.72, height * 0.36, width * 0.8, height * 0.3);
      context.moveTo(width * 0.5, height * 0.51); context.bezierCurveTo(width * 0.62, height * 0.58, width * 0.7, height * 0.64, width * 0.78, height * 0.68);
      context.moveTo(width * 0.5, height * 0.51); context.bezierCurveTo(width * 0.47, height * 0.65, width * 0.43, height * 0.75, width * 0.39, height * 0.82);
      context.moveTo(width * 0.5, height * 0.51); context.bezierCurveTo(width * 0.54, height * 0.65, width * 0.59, height * 0.75, width * 0.63, height * 0.82); context.stroke();
    };
    road(25, "rgba(18, 27, 22, .24)"); road(19, "#9b8c69"); road(1.5, "rgba(238, 217, 166, .24)");
  }
  private drawDecorations(context: CanvasRenderingContext2D, width: number, height: number): void {
    const trees: Array<[number, number]> = [[0.08,0.12],[0.11,0.47],[0.08,0.83],[0.33,0.12],[0.69,0.12],[0.91,0.15],[0.93,0.5],[0.91,0.86],[0.31,0.91],[0.72,0.91],[0.13,0.56],[0.87,0.58],[0.29,0.42],[0.71,0.48]];
    for (const [x, y] of trees) {
      const px = x * width, py = y * height;
      context.fillStyle = "rgba(12, 24, 20, .34)"; context.beginPath(); context.ellipse(px + 5, py + 8, 14, 8, 0, 0, Math.PI * 2); context.fill();
      context.fillStyle = "#263d2e"; context.beginPath(); context.arc(px, py, 12, 0, Math.PI * 2); context.fill();
      context.fillStyle = "#405b3c"; context.beginPath(); context.arc(px - 3, py - 4, 8, 0, Math.PI * 2); context.fill();
      context.fillStyle = "#6f8050"; context.beginPath(); context.arc(px - 5, py - 6, 3, 0, Math.PI * 2); context.fill();
    }
    context.strokeStyle = "rgba(220, 193, 125, .42)"; context.lineWidth = 2; context.strokeRect(12, 12, width - 24, height - 24);
    context.strokeStyle = "rgba(12, 25, 19, .55)"; context.lineWidth = 1; context.strokeRect(18, 18, width - 36, height - 36);
  }
  private drawBuilding(context: CanvasRenderingContext2D, x: number, y: number, scale: number, color: string,
    symbol: string, name: string, level: number, selected: boolean): void {
    const w = 68 * scale, h = 54 * scale, bodyY = y - h * 0.3;
    context.fillStyle = "rgba(9, 18, 15, .42)"; context.beginPath(); context.ellipse(x + 5, y + 18 * scale, 46 * scale, 15 * scale, 0, 0, Math.PI * 2); context.fill();
    if (selected) {
      context.strokeStyle = "rgba(233, 195, 111, .95)"; context.lineWidth = 3; context.beginPath(); context.ellipse(x, y + 10 * scale, 54 * scale, 34 * scale, 0, 0, Math.PI * 2); context.stroke();
      context.fillStyle = "rgba(230, 190, 105, .1)"; context.fill();
    }
    context.fillStyle = "#665d49"; context.fillRect(x - w / 2, bodyY, w, h * 0.7);
    context.fillStyle = color; context.beginPath(); context.moveTo(x - w * 0.62, bodyY + 4 * scale); context.lineTo(x, bodyY - 25 * scale); context.lineTo(x + w * 0.62, bodyY + 4 * scale); context.closePath(); context.fill();
    context.strokeStyle = "rgba(26, 29, 24, .72)"; context.lineWidth = 2; context.stroke();
    context.fillStyle = "#d7c89f"; context.fillRect(x - 5 * scale, bodyY + 12 * scale, 10 * scale, 24 * scale);
    context.fillStyle = "#2d342b"; context.fillRect(x - 2 * scale, bodyY + 22 * scale, 4 * scale, 14 * scale);
    context.fillStyle = "#ead8a8"; context.font = `700 ${14 * scale}px Georgia, serif`; context.textAlign = "center"; context.textBaseline = "middle"; context.fillText(symbol, x, bodyY - 10 * scale);
    context.fillStyle = "rgba(13, 22, 18, .88)"; context.fillRect(x - 19 * scale, bodyY + h * 0.72, 38 * scale, 16 * scale);
    context.strokeStyle = selected ? "#e8c577" : "rgba(230, 216, 175, .28)"; context.lineWidth = 1; context.strokeRect(x - 19 * scale, bodyY + h * 0.72, 38 * scale, 16 * scale);
    context.fillStyle = "#f0e6c9"; context.font = "600 9px Arial, sans-serif"; context.fillText(`LV ${level}`, x, bodyY + h * 0.72 + 8 * scale);
    context.fillStyle = selected ? "#f0d28d" : "rgba(245, 239, 218, .88)"; context.font = "600 10px Arial, sans-serif"; context.fillText(name.toUpperCase(), x, bodyY + h + 29 * scale);
  }
  private handleCanvasClick = (event: MouseEvent): void => {
    if (!this.state) return;
    const bounds = this.canvas.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width, y = (event.clientY - bounds.top) / bounds.height;
    let nearest: { id: string; distance: number } | null = null;
    for (const building of this.state.buildings) {
      const definition = BUILDINGS[building.definitionId];
      const dx = x - definition.mapPosition.x, dy = (y - definition.mapPosition.y) * (bounds.height / bounds.width);
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (!nearest || distance < nearest.distance) nearest = { id: building.id, distance };
    }
    if (nearest && nearest.distance < 0.12) this.onSelectBuilding(nearest.id);
  };
}
