import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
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

function addGrain(ctx: CanvasRenderingContext2D) {
  const tile = surface(128, 128);
  const noise = tile.createImageData(128, 128);
  // 初期表示の静止画と移動後の床に同じ粒状感を残す。
  let seed = 739;
  for (let i = 0; i < noise.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const tone = seed >>> 25;
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = tone;
    noise.data[i + 3] = 16;
  }
  tile.putImageData(noise, 0, 0);
  ctx.fillStyle = ctx.createPattern(tile.canvas, "repeat")!;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

function repeating(ctx: CanvasRenderingContext2D) {
  const map = texture(ctx);
  map.wrapS = RepeatWrapping;
  return map;
}

export function wallTexture(stops: [number, string][]) {
  const ctx = surface(384, 768);
  const gradient = ctx.createLinearGradient(0, 0, 0, 768);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 384, 768);

  const sides = ctx.createLinearGradient(0, 0, 384, 0);
  sides.addColorStop(0, "#09070d77");
  sides.addColorStop(0.22, "#0b091000");
  sides.addColorStop(0.78, "#0b091000");
  sides.addColorStop(1, "#09070d77");
  ctx.fillStyle = sides;
  ctx.fillRect(0, 0, 384, 768);
  // 壁の曲面を分断しないよう、額間の縦枠は細い陰影だけで立ち上げる。
  for (const x of [12, 371]) {
    ctx.fillStyle = "#09070d70";
    ctx.fillRect(x, 256, 2, 480);
    ctx.fillStyle = "#ebc69329";
    ctx.fillRect(x - 1, 256, 1, 480);
  }
  for (const y of [243, 254, 736]) {
    ctx.fillStyle = "#0e0c1466";
    ctx.fillRect(0, y, 384, 6);
    ctx.fillStyle = "#dbb57755";
    ctx.fillRect(0, y, 384, 1);
  }
  ctx.beginPath();
  ctx.moveTo(35, 719);
  ctx.lineTo(35, 354);
  ctx.bezierCurveTo(35, 254, 349, 254, 349, 354);
  ctx.lineTo(349, 719);
  ctx.closePath();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#100d1566";
  ctx.stroke();
  ctx.translate(0, 1);
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = "#deb57a48";
  ctx.stroke();
  ctx.resetTransform();
  addGrain(ctx);
  return repeating(ctx);
}

export function floorTexture() {
  const ctx = surface(384, 384);
  const gradient = ctx.createLinearGradient(0, 0, 0, 384);
  gradient.addColorStop(0, "#100e15");
  gradient.addColorStop(0.16, "#19171f");
  gradient.addColorStop(1, "#1f1d24");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 384, 384);
  ctx.fillStyle = "#0e0c13ad";
  for (const x of [0, 192]) ctx.fillRect(x, 0, 1.5, 384);
  for (const y of [192, 383]) ctx.fillRect(0, y, 384, 1.5);

  // 磨いた床に残る反射は照明の真下から回廊中央へ向けてぼかす。
  ctx.save();
  ctx.translate(192, 83);
  ctx.scale(0.56, 1);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 286);
  light.addColorStop(0, "#ffcc8370");
  light.addColorStop(0.28, "#eda15d3d");
  light.addColorStop(0.7, "#db8c5313");
  light.addColorStop(1, "#d1975e00");
  ctx.fillStyle = light;
  ctx.fillRect(-286, -83, 572, 370);
  ctx.restore();
  for (const [y, thickness] of [
    [55, 1.5],
    [62, 3],
  ]) {
    ctx.fillStyle = "#cba56880";
    ctx.fillRect(0, y, 384, thickness);
    ctx.fillStyle = "#13101ab3";
    ctx.fillRect(0, y + thickness, 384, 1);
  }
  addGrain(ctx);
  return repeating(ctx);
}

export function brassTexture() {
  const ctx = surface(568, 756);
  // 画面上で細くなる額の面取りは、形状を増やさずに色の帯で表現する。
  const gradient = ctx.createLinearGradient(0, 0, 102, 756);
  gradient.addColorStop(0, "#ffda8a");
  gradient.addColorStop(0.24, "#bb8039");
  gradient.addColorStop(0.67, "#876038");
  gradient.addColorStop(1, "#dcac60");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 568, 756);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffc88c";
  ctx.strokeRect(1, 1, 566, 754);
  ctx.strokeRect(10, 10, 548, 736);
  ctx.strokeStyle = "#533118cf";
  ctx.strokeRect(5, 5, 558, 746);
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
  const ctx = surface(192, 256);
  ctx.fillStyle = "#0b080edb";
  ctx.shadowBlur = 12;
  ctx.shadowColor = "#08060b";
  ctx.fillRect(17, 16, 158, 224);
  return texture(ctx);
}

export function exhibitTextures(
  item: HallItem,
  index: number,
  anisotropy: number,
  posterScale: number,
) {
  const poster = surface(544 * posterScale, 732 * posterScale);
  poster.scale(posterScale, posterScale);
  if (posterScale > 1) poster.imageSmoothingQuality = "high";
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
