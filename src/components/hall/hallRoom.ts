import {
  BackSide,
  BoxGeometry,
  CircleGeometry,
  CylinderGeometry,
  FrontSide,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
  type Scene,
  type Texture,
} from "three";
import {
  brassTexture,
  exhibitTextures,
  floorTexture,
  lightTexture,
  shadowTexture,
  wallTexture,
  yieldToBrowser,
  type HallItem,
} from "./hallTextures";

export const outerRadius = 18;
export const innerRadius = 12.2;
export const stepAngle = (2 * Math.PI) / 36;
export const printWidth = 1.36;
export const printHeight = (printWidth * 763) / 567;
export const printCenterY = 1.95;
const wallHeight = 6.2;

export type Frame = {
  index: number;
  angle: number;
  outer: boolean;
  matrix: Matrix4;
};

function bend(radius: number, sign: number) {
  const geometry = new PlaneGeometry(
    1.75 * printWidth,
    1.6 * printHeight,
    32,
    1,
  );
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    positions.setZ(i, sign * (radius - Math.sqrt(radius * radius - x * x)));
  }
  return geometry;
}

function framesFor(count: number, outer: boolean, itemCount: number): Frame[] {
  return Array.from({ length: count }, (_, slot) => {
    const angle = ((slot + (outer ? 0 : 0.5)) * 2 * Math.PI) / count;
    const radius = outer ? outerRadius - 0.02 : innerRadius + 0.02;
    const matrix = new Matrix4().makeRotationY(
      ((outer ? -1 : 1) * Math.PI) / 2 - angle,
    );
    matrix.setPosition(radius * Math.cos(angle), 0, radius * Math.sin(angle));
    return {
      // 入口から見える外壁と内壁に、代表作とその次の作品を並べる。
      index: (count - 1 - slot + (outer ? 0 : 1)) % itemCount,
      angle,
      outer,
      matrix,
    };
  });
}

export async function buildRoom(
  scene: Scene,
  items: HallItem[],
  anisotropy: number,
  signal: AbortSignal,
) {
  const outer = framesFor(Math.max(36, items.length), true, items.length);
  const inner = framesFor(24, false, items.length);
  const frames = [...outer, ...inner];
  const plane = (w: number, h: number) => new PlaneGeometry(w, h);
  const brass = new MeshBasicMaterial({ color: "#b8893e" });
  const darkBrass = new MeshBasicMaterial({ color: "#664923" });
  const surfaceMaps: Texture[] = [];
  function mapped(map: Texture, transparent = false) {
    surfaceMaps.push(map);
    return new MeshBasicMaterial({
      map,
      transparent,
      depthWrite: !transparent,
    });
  }
  const outerWall = new Mesh(
    new CylinderGeometry(outerRadius, outerRadius, wallHeight, 160, 1, true),
    mapped(
      wallTexture([
        [0, "#1c1a21"],
        [0.2, "#2a2730"],
        [0.6, "#2a2730"],
        [0.86, "#25222b"],
        [1, "#18161c"],
      ]),
    ),
  );
  outerWall.position.y = wallHeight / 2;
  outerWall.material.side = BackSide;
  const innerWall = new Mesh(
    new CylinderGeometry(innerRadius, innerRadius, wallHeight, 120, 1, true),
    mapped(
      wallTexture([
        [0, "#1e1c23"],
        [0.3, "#2e2b35"],
        [0.8, "#2a2730"],
        [1, "#1a181f"],
      ]),
    ),
  );
  innerWall.position.y = wallHeight / 2;
  // 円柱のUVは正のZ軸から始まるため、額の基準である正のX軸へ揃える。
  for (const [wall, row] of [
    [outerWall, outer],
    [innerWall, inner],
  ] as const) {
    const map = wall.material.map!;
    map.repeat.x = row.length;
    map.offset.x = (row[0].outer ? 0.5 : 0) - row.length / 4;
    map.anisotropy = Math.min(4, anisotropy);
  }
  scene.add(outerWall, innerWall);
  await yieldToBrowser(signal);
  const center = (innerRadius + outerRadius) / 2;
  const stone = floorTexture();
  stone.anisotropy = Math.min(8, anisotropy);
  const floorMaterial = mapped(stone);
  // 壁ごとに額の間隔が違うため、床の左右でそれぞれ一灯分の反射を繰り返す。
  for (const row of [outer, inner]) {
    const outside = row[0].outer;
    const segments = 288;
    const ring = new RingGeometry(
      outside ? center : innerRadius - 0.03,
      outside ? outerRadius + 0.03 : center,
      segments,
    );
    const uv = ring.attributes.uv;
    for (let i = 0; i <= segments; i++) {
      const u = (i / segments) * row.length + (outside ? 0.5 : 0);
      uv.setXY(i, u, outside ? 0 : 1);
      uv.setXY(i + segments + 1, u, outside ? 1 : 0);
    }
    const floor = new Mesh(ring, floorMaterial);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
  }
  const ceiling = new Mesh(
    new CircleGeometry(outerRadius, 160),
    new MeshBasicMaterial({ color: "#211e26", side: BackSide }),
  );
  ceiling.position.y = wallHeight;
  ceiling.rotation.x = -Math.PI / 2;
  scene.add(ceiling);
  await yieldToBrowser(signal);

  // 巾木の二段の縁は、暗い壁と床が接する曲線だけを拾う。
  for (const radius of [outerRadius, innerRadius]) {
    const side = radius === outerRadius ? BackSide : FrontSide;
    const offset = radius === outerRadius ? -1 : 1;
    for (const [y, height, lip, color] of [
      [0.09, 0.18, 0.035, "#211d24"],
      [0.19, 0.019, 0.05, "#494047"],
    ] as const) {
      const trimRadius = radius + offset * lip;
      const molding = new Mesh(
        new CylinderGeometry(trimRadius, trimRadius, height, 160, 1, true),
        new MeshBasicMaterial({ color, side }),
      );
      molding.position.y = y;
      scene.add(molding);
    }
  }

  function batch(
    positions: Frame[],
    geometry: BufferGeometry,
    material: Material,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new InstancedMesh(geometry, material, positions.length);
    const local = new Matrix4().makeTranslation(x, y, z);
    const placed = new Matrix4();
    positions.forEach((frame, i) =>
      mesh.setMatrixAt(i, placed.multiplyMatrices(frame.matrix, local)),
    );
    mesh.computeBoundingSphere();
    scene.add(mesh);
    return mesh;
  }

  const glow = mapped(lightTexture(), true);
  for (const [wall, radius, sign] of [
    [outer, 17.98, 1],
    [inner, 12.22, -1],
  ] as const) {
    batch(
      wall,
      bend(radius, sign),
      glow,
      0,
      printCenterY + 0.276 * printHeight,
      0.007,
    ).renderOrder = 1;
  }
  batch(
    frames,
    plane(printWidth * 1.25, printHeight * 1.18),
    mapped(shadowTexture(), true),
    0.018,
    printCenterY - 0.06,
    0.012,
  ).renderOrder = 2;
  batch(
    frames,
    new BoxGeometry(printWidth + 0.085, printHeight + 0.085, 0.064),
    darkBrass,
    0,
    printCenterY,
    0.045,
  );
  batch(
    frames,
    new BoxGeometry(printWidth + 0.062, printHeight + 0.062, 0.018),
    brass,
    0,
    printCenterY,
    0.077,
  );
  batch(
    frames,
    plane(printWidth + 0.062, printHeight + 0.062),
    mapped(brassTexture()),
    0,
    printCenterY,
    0.087,
  );

  const lampY = printCenterY + printHeight / 2 + 0.21;
  batch(
    frames,
    new BoxGeometry(0.065, 0.085, 0.13),
    darkBrass,
    0,
    lampY,
    0.065,
  );
  batch(frames, new BoxGeometry(0.4, 0.037, 0.07), brass, 0, lampY, 0.14);
  batch(
    frames,
    plane(0.37, 0.012),
    new MeshBasicMaterial({ color: "#fff0bb" }),
    0,
    lampY - 0.014,
    0.177,
  );

  const printPlane = plane(printWidth, printHeight);
  const labelPlane = plane(0.92, (0.92 * 260) / 640);
  const printMeshes: InstancedMesh[] = [];
  const frameLookup = new Map<InstancedMesh, Frame[]>();
  const artwork = [];
  const roomMaps = surfaceMaps.slice();
  for (const [index, item] of items.entries()) {
    await yieldToBrowser(signal);
    const textures = exhibitTextures(item, index, anisotropy);
    const positions = frames.filter((frame) => frame.index === index);
    const mesh = batch(
      positions,
      printPlane,
      mapped(textures.artMap),
      0,
      printCenterY,
      0.09,
    );
    printMeshes.push(mesh);
    frameLookup.set(mesh, positions);
    const label = batch(
      positions,
      labelPlane,
      mapped(textures.labelMap, true),
      -printWidth / 2 + 0.46,
      printCenterY - printHeight / 2 - 0.42,
      0.025,
    );
    label.renderOrder = 3;
    artwork.push(textures);
  }
  scene.updateMatrixWorld(true);
  return {
    outer,
    inner,
    walls: [outerWall, innerWall],
    printMeshes,
    frameLookup,
    artwork,
    roomMaps,
  };
}

export function projectedPrint(
  frame: Frame,
  project: (point: Vector3) => { x: number; y: number },
) {
  const corners: { x: number; y: number }[] = [];
  for (const x of [-printWidth / 2, printWidth / 2]) {
    for (const y of [-printHeight / 2, printHeight / 2]) {
      corners.push(
        project(
          new Vector3(x, printCenterY + y, 0.09).applyMatrix4(frame.matrix),
        ),
      );
    }
  }
  const xs = corners.map((point) => point.x);
  const ys = corners.map((point) => point.y);
  return new DOMRect(
    Math.min(...xs),
    Math.min(...ys),
    Math.max(...xs) - Math.min(...xs),
    Math.max(...ys) - Math.min(...ys),
  );
}
