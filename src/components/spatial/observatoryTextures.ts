import {
  CanvasTexture,
  CubeTexture,
  ImageLoader,
  SRGBColorSpace,
  type LoadingManager,
} from "three";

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

export function studioReflection(manager: LoadingManager) {
  const texture = new CubeTexture<HTMLCanvasElement>();
  texture.colorSpace = SRGBColorSpace;
  new ImageLoader(manager).load(
    "/images/spatial/studio-reflection.webp",
    (atlas) => {
      const size = atlas.height;
      texture.images = Array.from({ length: 6 }, (_, i) => {
        const face = surface(size, size);
        face.drawImage(atlas, -i * size, 0);
        return face.canvas;
      });
      texture.needsUpdate = true;
    },
  );
  return texture;
}

export function radialTexture(stops: ReadonlyArray<readonly [number, string]>) {
  const context = surface(128, 128);
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return textureFrom(context);
}
