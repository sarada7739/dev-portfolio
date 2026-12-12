import {
  BackSide,
  BoxGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  Float32BufferAttribute,
  FrontSide,
  Frustum,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NoColorSpace,
  PlaneGeometry,
  RingGeometry,
  ShaderLib,
  Sphere,
  Vector3,
  type BufferGeometry,
  type Camera,
  type Material,
  type Scene,
  type Texture,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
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
const innerSegments = 120;
const core = innerRadius * Math.cos(Math.PI / innerSegments);

// 円周の継ぎ目をまたぐ範囲も1回で描けるように、頂点は共有してインデックスだけを2周分持つ。
function visibleArc(geometry: CylinderGeometry | RingGeometry) {
  const indices = geometry.index!.array;
  const segments = indices.length / 6;
  geometry.setIndex([...indices, ...indices]);
  const cylinder = geometry instanceof CylinderGeometry;
  const origin = cylinder ? Math.PI / 2 : 0;
  const radius = cylinder
    ? geometry.parameters.radiusTop
    : geometry.parameters.outerRadius;
  const furthest = Math.acos(core / radius);
  const perRadian = segments / (2 * Math.PI);

  return (angle: number, horizon: number) => {
    const middle = Math.floor((origin - angle) * perRadian);
    const half = Math.ceil((horizon + furthest) * perRadian) + 1;
    const first = (middle - half + segments) % segments;
    geometry.setDrawRange(first * 6, half * 12);
  };
}

export type Frame = {
  index: number;
  angle: number;
  outer: boolean;
  matrix: Matrix4;
  bounds: Sphere;
  visible: boolean;
};

function bend(radius: number, sign: number) {
  const geometry = new PlaneGeometry(
    1.75 * printWidth,
    1.6 * printHeight,
    32,
    1,
  );
  const { position: positions, uv } = geometry.attributes;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    positions.setZ(i, sign * (radius - Math.sqrt(radius * radius - x * x)));
    // 光の下端は透明なので、元の絵の位置とUVの対応を保って切り詰める。
    if (uv.getY(i) === 0) {
      positions.setY(i, -0.4 * printHeight);
      uv.setY(i, 0.25);
    }
  }
  return geometry;
}

// 色の違いは頂点に持たせ、同じ位置に並ぶ額の土台と照明を一度に描く。
function fittings() {
  const brass = "#b8893e";
  const bronze = "#664923";
  const lampY = printCenterY + printHeight / 2 + 0.21;
  function piece(
    geometry: BufferGeometry,
    color: string,
    y: number,
    z: number,
  ) {
    const tint = new Color(color);
    const rgb = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) tint.toArray(rgb, i);
    geometry.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    return geometry.translate(0, y, z);
  }
  return mergeGeometries([
    piece(
      new BoxGeometry(printWidth + 0.062, printHeight + 0.062, 0.018),
      brass,
      printCenterY,
      0.077,
    ),
    piece(
      new BoxGeometry(printWidth + 0.085, printHeight + 0.085, 0.064),
      bronze,
      printCenterY,
      0.045,
    ),
    piece(new BoxGeometry(0.065, 0.085, 0.13), bronze, lampY, 0.065),
    piece(new BoxGeometry(0.4, 0.037, 0.07), brass, lampY, 0.14),
    piece(new PlaneGeometry(0.37, 0.012), "#fff0bb", lampY - 0.014, 0.177),
  ]);
}

function border(width: number, height: number) {
  // 額に隠れる中央を抜く。斜めから見ても隙間が出ないよう作品の縁に余裕を残す。
  const geometry = new RingGeometry(0.8, 1, 4, 1, Math.PI / 4);
  geometry.scale(width / Math.SQRT2, height / Math.SQRT2, 1);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    uv.setXY(
      i,
      0.5 + position.getX(i) / width,
      0.5 + position.getY(i) / height,
    );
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
      // 額の左右に広がる光と下の銘板を含め、端が見える間は一式を残す。
      bounds: new Sphere(new Vector3(0, 2.2, 0).applyMatrix4(matrix), 2.2),
      visible: true,
    };
  });
}

export async function buildRoom(
  scene: Scene,
  items: HallItem[],
  anisotropy: number,
  signal: AbortSignal,
  posterScale: number,
) {
  const outer = framesFor(Math.max(36, items.length), true, items.length);
  const inner = framesFor(24, false, items.length);
  const frames = [...outer, ...inner];
  const plane = (w: number, h: number) => new PlaneGeometry(w, h);
  const surfaceMaps: Texture[] = [];
  function mapped(map: Texture, transparent = false) {
    surfaceMaps.push(map);
    return new MeshBasicMaterial({
      map,
      transparent,
      depthWrite: !transparent,
    });
  }
  function bakedSurface(map: Texture) {
    const material = mapped(map);
    // 壁と床だけは、Canvasで決めた表示色のまま補間して霧を重ねる。
    const conversion = "#include <colorspace_fragment>";
    if (!ShaderLib.basic.fragmentShader.includes(conversion)) return material;
    map.colorSpace = NoColorSpace;
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(conversion, "");
    };
    return material;
  }
  const outerWall = new Mesh(
    new CylinderGeometry(outerRadius, outerRadius, wallHeight, 160, 1, true),
    bakedSurface(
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
    new CylinderGeometry(
      innerRadius,
      innerRadius,
      wallHeight,
      innerSegments,
      1,
      true,
    ),
    bakedSurface(
      wallTexture([
        [0, "#1e1c23"],
        [0.3, "#2e2b35"],
        [0.8, "#2a2730"],
        [1, "#1a181f"],
      ]),
    ),
  );
  innerWall.position.y = wallHeight / 2;
  outerWall.renderOrder = 1;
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
  const arcs = [visibleArc(outerWall.geometry), visibleArc(innerWall.geometry)];
  await yieldToBrowser(signal);
  const center = (innerRadius + outerRadius) / 2;
  const stone = floorTexture();
  stone.anisotropy = Math.min(8, anisotropy);
  const floorMaterial = bakedSurface(stone);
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
    arcs.push(visibleArc(ring));
    floor.renderOrder = 2;
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
  }
  const ceiling = new Mesh(
    new CircleGeometry(outerRadius, 160),
    new MeshBasicMaterial({ color: "#211e26", side: BackSide }),
  );
  ceiling.position.y = wallHeight;
  ceiling.renderOrder = 2;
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
      arcs.push(visibleArc(molding.geometry));
      scene.add(molding);
    }
  }

  const batches: (() => void)[] = [];

  function batch(
    positions: Frame[],
    geometry: BufferGeometry,
    material: Material,
    x: number,
    y: number,
    z: number,
    order = 0,
  ) {
    const mesh = new InstancedMesh(geometry, material, positions.length);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.renderOrder = order;
    const local = new Matrix4().makeTranslation(x, y, z);
    const placed = new Matrix4();
    positions.forEach((frame, i) =>
      mesh.setMatrixAt(i, placed.multiplyMatrices(frame.matrix, local)),
    );
    // 再配置後も全候補を囲む球を使い、カメラの移動時に再計算しない。
    mesh.computeBoundingSphere();
    const active = positions.slice();
    batches.push(() => {
      let count = 0;
      let changed = false;
      for (const frame of positions) {
        if (!frame.visible) continue;
        // 選択判定も描画も同じインスタンス番号を使う。
        if (active[count] !== frame) {
          active[count] = frame;
          mesh.setMatrixAt(count, placed.multiplyMatrices(frame.matrix, local));
          changed = true;
        }
        count++;
      }
      mesh.count = count;
      mesh.visible = count > 0;
      if (changed) mesh.instanceMatrix.needsUpdate = true;
    });
    scene.add(mesh);
    return { mesh, active };
  }

  const frustum = new Frustum();
  const projection = new Matrix4();
  const tangent = (radiusSquared: number) =>
    Math.sqrt(Math.max(0, radiusSquared - core * core));
  const outerReach = tangent(outerRadius ** 2);
  const innerReach = tangent((innerRadius + 0.3) ** 2);

  function updateVisibility(camera: Camera) {
    projection.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    frustum.setFromProjectionMatrix(projection);
    const { x, z } = camera.position;
    // 内壁に接する視線の両側の長さを足すと、壁越しにならない水平距離の上限になる。
    const reach = tangent(x * x + z * z);
    const angle = Math.atan2(z, x);
    const horizon = Math.atan2(reach, core);
    for (const update of arcs) update(angle, horizon);
    let changed = false;
    for (const frame of frames) {
      const { center, radius } = frame.bounds;
      const limit = reach + (frame.outer ? outerReach : innerReach) + radius;
      const visible =
        (x - center.x) ** 2 + (z - center.z) ** 2 <= limit * limit &&
        frustum.intersectsSphere(frame.bounds);
      if (frame.visible === visible) continue;
      frame.visible = visible;
      changed = true;
    }
    if (changed) for (const update of batches) update();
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
      1,
    );
  }
  batch(
    frames,
    border(printWidth * 1.25, printHeight * 1.18),
    mapped(shadowTexture(), true),
    0.018,
    printCenterY - 0.06,
    0.012,
    2,
  );
  // 不透明面は手前から描いて、作品に隠れる額と壁の着色を省く。
  batch(
    frames,
    fittings(),
    new MeshBasicMaterial({ vertexColors: true }),
    0,
    0,
    0,
    -1,
  );
  const rim = brassTexture();
  rim.anisotropy = Math.min(4, anisotropy);
  batch(
    frames,
    border(printWidth + 0.062, printHeight + 0.062),
    mapped(rim),
    0,
    printCenterY,
    0.087,
    -3,
  );

  const printPlane = plane(printWidth, printHeight);
  const labelPlane = plane(0.92, (0.92 * 260) / 640);
  const printMeshes: InstancedMesh[] = [];
  const frameLookup = new Map<InstancedMesh, Frame[]>();
  const artwork = [];
  const roomMaps = surfaceMaps.slice();
  for (const [index, item] of items.entries()) {
    await yieldToBrowser(signal);
    const textures = exhibitTextures(item, index, anisotropy, posterScale);
    const positions = frames.filter((frame) => frame.index === index);
    const { mesh, active } = batch(
      positions,
      printPlane,
      mapped(textures.artMap),
      0,
      printCenterY,
      0.09,
      -4,
    );
    printMeshes.push(mesh);
    frameLookup.set(mesh, active);
    batch(
      positions,
      labelPlane,
      mapped(textures.labelMap, true),
      -printWidth / 2 + 0.46,
      printCenterY - printHeight / 2 - 0.42,
      0.025,
      3,
    );
    artwork.push(textures);
  }
  scene.updateMatrixWorld(true);
  // 移動するのはカメラだけで、額の表示切り替えはインスタンス内で完結する。
  scene.matrixWorldAutoUpdate = false;
  return {
    outer,
    inner,
    innerWall,
    printMeshes,
    frameLookup,
    updateVisibility,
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
