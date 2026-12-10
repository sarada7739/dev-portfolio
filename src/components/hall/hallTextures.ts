import { CanvasTexture, SRGBColorSpace } from "three";
import { site } from "@/data";

export type HallItem = { title: string; image: string; meta: string };

export async function yieldToBrowser(signal: AbortSignal) {
  const scheduler = (
    window as Window & { scheduler?: { yield(): Promise<void> } }
  ).scheduler;
  if (scheduler?.yield) await scheduler.yield();
  else await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
  signal.throwIfAborted();
}

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("回廊の画材を初期化できませんでした。");
  return context;
}

function texture(context: CanvasRenderingContext2D) {
  const map = new CanvasTexture(context.canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

export function wallTexture(stops: [number, string][]) {
  const ctx = surface(4, 256);
  const gradient = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 4, 256);
  return texture(ctx);
}

export function floorTexture(inside: number, outside: number) {
  const ctx = surface(1024, 1024);
  const inner = (512 * inside) / outside;
  const gradient = ctx.createRadialGradient(512, 512, inner, 512, 512, 512);
  gradient.addColorStop(0, "#16141a");
  gradient.addColorStop(0.55, "#1f1d24");
  gradient.addColorStop(1, "#18161c");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1024, 1024);
  // 壁際の目地を薄く残し、曲がっていく床の輪郭を見せる。
  ctx.strokeStyle = "rgba(195,174,143,.15)";
  ctx.lineWidth = 0.8;
  for (const radius of [inner + 8, 502]) {
    ctx.beginPath();
    ctx.arc(512, 512, radius, 0, 2 * Math.PI);
    ctx.stroke();
  }
  return texture(ctx);
}

export function lightTexture() {
  const ctx = surface(256, 512);
  ctx.save();
  ctx.translate(128, 166);
  ctx.scale(1, 1.55);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 128);
  gradient.addColorStop(0, "rgba(255,196,120,.95)");
  gradient.addColorStop(0.32, "rgba(255,191,116,.59)");
  gradient.addColorStop(0.66, "rgba(240,165,89,.19)");
  gradient.addColorStop(1, "rgba(230,156,86,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(-128, -160, 256, 320);
  ctx.restore();
  ctx.globalCompositeOperation = "destination-in";
  const mask = ctx.createLinearGradient(0, 0, 0, 512);
  mask.addColorStop(0.025, "rgba(255,255,255,0)");
  mask.addColorStop(0.07, "rgba(255,255,255,.10)");
  mask.addColorStop(0.14, "rgba(255,255,255,.70)");
  mask.addColorStop(0.2, "#fff");
  mask.addColorStop(0.4, "#fff");
  mask.addColorStop(0.7, "rgba(255,255,255,.16)");
  mask.addColorStop(0.9, "rgba(255,255,255,0)");
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, 256, 512);
  return texture(ctx);
}

export function shadowTexture() {
  const ctx = surface(64, 64);
  const gradient = ctx.createRadialGradient(32, 32, 8, 32, 32, 32);
  gradient.addColorStop(0, "rgba(0,0,0,.5)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return texture(ctx);
}

export function exhibitTextures(
  item: HallItem,
  index: number,
  anisotropy: number,
) {
  const poster = surface(544, 732);
  const label = surface(640, 260);
  const artMap = texture(poster);
  const labelMap = texture(label);
  artMap.anisotropy = labelMap.anisotropy = anisotropy;

  function paint(image?: HTMLImageElement) {
    const paper = poster.createLinearGradient(0, 0, 544, 732);
    paper.addColorStop(0, "#e3d4b9");
    paper.addColorStop(1, "#c7ae88");
    poster.fillStyle = paper;
    poster.fillRect(0, 0, 544, 732);
    poster.fillStyle = "#3f3840";
    poster.fillRect(30, 32, 484, 528);
    if (image?.naturalWidth) {
      const scale = Math.max(
        484 / image.naturalWidth,
        528 / image.naturalHeight,
      );
      const w = 484 / scale;
      const h = 528 / scale;
      poster.drawImage(
        image,
        (image.naturalWidth - w) / 2,
        (image.naturalHeight - h) / 2,
        w,
        h,
        30,
        32,
        484,
        528,
      );
      poster.fillStyle = "rgba(161,115,65,.09)";
      poster.fillRect(30, 32, 484, 528);
    }
    poster.fillStyle = "#423327";
    poster.font = '400 17px "DM Mono", monospace';
    poster.fillText("N° " + String(index + 1).padStart(2, "0"), 32, 611);
    poster.font = 'italic 400 54px "Newsreader", "Yu Mincho", Georgia, serif';
    poster.fillText(item.title, 30, 684, 484);
    poster.fillStyle = "#9b8565";
    poster.fillRect(30, 705, 484, 1);
    label.clearRect(0, 0, 640, 260);
    label.fillStyle = "#F2ECE2";
    label.font = '500 58px "Newsreader", Georgia, serif';
    label.fillText(site.author, 30, 82, 590);
    label.font = 'italic 400 54px "Newsreader", "Yu Mincho", Georgia, serif';
    label.fillText(item.title, 30, 150, 590);
    label.font = '400 30px "DM Mono", monospace';
    label.fillStyle = "rgba(242,236,226,.78)";
    label.fillText(item.meta + " · PROJECT", 30, 215, 590);
    artMap.needsUpdate = labelMap.needsUpdate = true;
  }

  return { artMap, labelMap, paint };
}
