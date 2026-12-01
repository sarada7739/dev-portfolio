import { CanvasTexture, CubeTexture, SRGBColorSpace } from "three";

export function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function surface(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("観測機の材質を生成できませんでした。");
  return context;
}

function textureFrom(context: CanvasRenderingContext2D) {
  const texture = new CanvasTexture(context.canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function studioReflection() {
  const size = 48;
  const directions = [
    (u: number, v: number) => [1, -v, -u],
    (u: number, v: number) => [-1, -v, u],
    (u: number, v: number) => [u, 1, v],
    (u: number, v: number) => [u, -1, -v],
    (u: number, v: number) => [u, -v, 1],
    (u: number, v: number) => [-u, -v, -1],
  ];
  const faces = directions.map((direction) => {
    const face = surface(size, size);
    const pixels = face.createImageData(size, size);
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        const normal = direction(
          (2 * col + 1) / size - 1,
          (2 * row + 1) / size - 1,
        );
        const length = Math.hypot(...normal);
        const [x, y, z] = normal.map((value) => value / length);
        const window = Math.max(0, -0.64 * x + 0.61 * y + 0.46 * z) ** 9;
        const strip = Math.exp(
          -((x + z * 0.61 - 0.47) ** 2) / 0.016 - (y - 0.18) ** 2 / 0.49,
        );
        const rim = Math.max(0, 0.31 * x + 0.72 * y - 0.62 * z) ** 6;
        const offset = (row * size + col) * 4;
        pixels.data[offset] = 12 + 234 * window + 218 * strip + 153 * rim;
        pixels.data[offset + 1] = 16 + 211 * window + 168 * strip + 194 * rim;
        pixels.data[offset + 2] = 18 + 165 * window + 104 * strip + 182 * rim;
        pixels.data[offset + 3] = 255;
      }
    }
    face.putImageData(pixels, 0, 0);
    return face.canvas;
  });
  const texture = new CubeTexture(faces);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function celestialChart() {
  const width = 512;
  const height = 256;
  const chart = surface(width, height);
  const random = seededRandom(1987);
  const pixels = chart.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    const latitude = (0.5 - y / height) * Math.PI;
    for (let x = 0; x < width; x++) {
      const longitude = (x / width) * Math.PI * 2;
      const a = Math.cos(longitude) * Math.cos(latitude);
      const b = Math.sin(longitude) * Math.cos(latitude);
      const c = Math.sin(latitude);
      const field =
        Math.sin(5 * a - 3 * b + Math.sin(7 * c)) +
        0.55 * Math.sin(10 * b + 4 * c + 2 * Math.cos(4 * a)) +
        0.18 * Math.cos(17 * c - 8 * a);
      const contour =
        Math.max(0, 1 - 4.5 * Math.abs(Math.sin(field * 8))) * 0.45;
      const patina = Math.max(0, field * 0.3 + 0.28) + random() * 0.12;
      const offset = (y * width + x) * 4;
      pixels.data[offset] = 15 + 42 * patina + 105 * contour;
      pixels.data[offset + 1] = 42 + 84 * patina + 68 * contour;
      pixels.data[offset + 2] = 40 + 69 * patina + 41 * contour;
      pixels.data[offset + 3] = 255;
    }
  }
  chart.putImageData(pixels, 0, 0);
  chart.strokeStyle = "rgba(228,205,150,0.40)";
  chart.lineWidth = 0.7;
  chart.beginPath();
  for (let x = 0; x <= width; x += width / 24) {
    chart.moveTo(x, 0);
    chart.lineTo(x, height);
  }
  for (let y = height / 12; y < height; y += height / 12) {
    chart.moveTo(0, y);
    chart.lineTo(width, y);
  }
  chart.stroke();
  chart.fillStyle = "#f0dba9";
  for (let i = 0; i < 210; i++) {
    chart.beginPath();
    chart.arc(
      random() * width,
      random() * height,
      0.2 + random() ** 4 * 1.1,
      0,
      Math.PI * 2,
    );
    chart.fill();
  }
  return textureFrom(chart);
}

export function radialTexture(stops: ReadonlyArray<readonly [number, string]>) {
  const context = surface(128, 128);
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return textureFrom(context);
}
