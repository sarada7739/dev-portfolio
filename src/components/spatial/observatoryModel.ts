import { getImageProps } from "next/image";
import * as THREE from "three";
import {
  radialTexture,
  seededRandom,
  studioReflection,
} from "./observatoryTextures";

export type SpatialWork = { id: string; title: string; image: string };

const turn = Math.PI * 2;
const up = new THREE.Vector3(0, 1, 0);
const floorY = -2.45;
const centerY = 0.5;
const centerZ = -0.22;
const panelWidth = 1.48;
const panelHeight = 0.84;

function turned(profile: number[][], segments = 96) {
  return new THREE.LatheGeometry(
    profile.map(([radius, y]) => new THREE.Vector2(radius, y)),
    segments,
  );
}

function band(radius: number, width: number, depth: number) {
  const inner = radius - width / 2;
  const outer = radius + width / 2;
  const half = depth / 2;
  const bevel = Math.min(width, depth) * 0.24;
  return turned(
    [
      [inner, -half + bevel],
      [inner + bevel, -half],
      [outer - bevel, -half],
      [outer, -half + bevel],
      [outer, half - bevel],
      [outer - bevel, half],
      [inner + bevel, half],
      [inner, half - bevel],
      [inner, -half + bevel],
    ],
    120,
  );
}

function engravings(
  radius: number,
  width: number,
  depth: number,
  count: number,
) {
  const positions: number[] = [];
  for (const side of [-1, 1]) {
    const y = side * (depth / 2 + 0.002);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * turn;
      const length = i % 6 === 0 ? 0.78 : i % 3 === 0 ? 0.53 : 0.29;
      const outer = radius + width * 0.42;
      const inner = outer - width * length;
      positions.push(
        Math.sin(angle) * outer,
        y,
        Math.cos(angle) * outer,
        Math.sin(angle) * inner,
        y,
        Math.cos(angle) * inner,
      );
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  return new THREE.LineSegments(
    geometry,
    new THREE.LineBasicMaterial({ color: "#342820" }),
  );
}

function circularLine(
  radius: number,
  material: THREE.LineBasicMaterial,
  segments = 112,
) {
  const points = Array.from({ length: segments }, (_, i) => {
    const angle = (i / segments) * turn;
    return new THREE.Vector3(
      Math.sin(angle) * radius,
      0,
      Math.cos(angle) * radius,
    );
  });
  return new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(points),
    material,
  );
}

function addFloor(scene: THREE.Scene) {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 15),
    new THREE.MeshBasicMaterial({
      map: radialTexture([
        [0, "#27332d"],
        [0.38, "rgba(28,41,37,0.83)"],
        [0.74, "rgba(17,25,24,0.45)"],
        [1, "rgba(8,11,13,0)"],
      ]),
      transparent: true,
      depthWrite: false,
    }),
  );
  floor.position.set(0, floorY, centerZ);
  floor.rotation.x = -Math.PI / 2;
  floor.renderOrder = -3;
  scene.add(floor);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.5, 4.15),
    new THREE.MeshBasicMaterial({
      map: radialTexture([
        [0, "rgba(1,3,3,0.96)"],
        [0.22, "rgba(1,3,3,0.94)"],
        [0.56, "rgba(2,5,5,0.51)"],
        [1, "rgba(2,5,5,0)"],
      ]),
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.position.set(0.33, floorY + 0.012, centerZ - 0.28);
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = -1;
  scene.add(shadow);
  const etched = new THREE.LineBasicMaterial({
    color: "#6c7767",
    transparent: true,
    opacity: 0.27,
    depthWrite: false,
  });
  for (const radius of [1.28, 1.35, 2.48, 3.66]) {
    const line = circularLine(radius, etched);
    line.position.set(0, floorY + 0.015, centerZ);
    line.renderOrder = -2;
    scene.add(line);
  }
}

function dustField() {
  const stars = new THREE.Group();
  const random = seededRandom(4721);
  const mote = radialTexture([
    [0, "#ffffff"],
    [0.26, "#ffffff"],
    [0.54, "rgba(255,255,255,0.55)"],
    [1, "rgba(255,255,255,0)"],
  ]);
  for (const [count, size] of [
    [300, 0.035],
    [34, 0.07],
  ]) {
    const positions: number[] = [];
    const colors: number[] = [];
    const color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      positions.push(
        (random() - 0.5) * 17,
        random() * 8.3 - 2.4,
        -2.3 - random() * 5.7,
      );
      color.set(i % 5 === 0 ? "#e3b98e" : "#bed9cb");
      color.multiplyScalar(0.19 + random() * 0.56);
      colors.push(color.r, color.g, color.b);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    stars.add(
      new THREE.Points(
        geometry,
        new THREE.PointsMaterial({
          size,
          map: mote,
          transparent: true,
          depthWrite: false,
          vertexColors: true,
        }),
      ),
    );
  }
  return stars;
}

function addInstrument(
  scene: THREE.Scene,
  occluders: THREE.Object3D[],
  reflection: THREE.CubeTexture,
  chart: THREE.Texture,
) {
  function metal(color: string, shininess: number, reflectivity: number) {
    return new THREE.MeshPhongMaterial({
      color,
      specular: "#f3d2a1",
      shininess,
      envMap: reflection,
      reflectivity,
      combine: THREE.AddOperation,
    });
  }
  const brass = metal("#bd834c", 52, 0.46);
  const edge = metal("#e0aa70", 80, 0.66);
  const bronze = metal("#69492e", 43, 0.31);
  const gunmetal = metal("#34403b", 52, 0.2);
  const instrument = new THREE.Group();
  instrument.position.set(0, centerY, centerZ);
  scene.add(instrument);
  const beadGeometry = new THREE.SphereGeometry(1, 24, 16);

  function bead(
    parent: THREE.Object3D,
    material: THREE.Material,
    size: number,
    x: number,
    y: number,
    z: number,
  ) {
    const sphere = new THREE.Mesh(beadGeometry, material);
    sphere.position.set(x, y, z);
    sphere.scale.setScalar(size);
    parent.add(sphere);
    return sphere;
  }

  function ring(
    radius: number,
    width: number,
    depth: number,
    normal: number[],
    material: THREE.Material,
    ticks = 0,
  ) {
    const ring = new THREE.Group();
    ring.quaternion.setFromUnitVectors(
      up,
      new THREE.Vector3(...normal).normalize(),
    );
    const solid = new THREE.Mesh(band(radius, width, depth), material);
    ring.add(solid);
    occluders.push(solid);
    if (ticks) ring.add(engravings(radius, width, depth, ticks));
    instrument.add(ring);
    return ring;
  }

  const limb = ring(2.27, 0.19, 0.088, [-0.44, 0.76, 0.48], brass, 180);
  const wire = circularLine(
    2.27 - 0.065,
    new THREE.LineBasicMaterial({ color: "#e3bd82" }),
  );
  wire.position.y = 0.046;
  limb.add(wire);
  for (let i = 0; i < 8; i++) {
    const phase = (i / 8) * turn;
    bead(
      limb,
      edge,
      i % 2 ? 0.033 : 0.049,
      Math.sin(phase) * 2.27,
      0.048,
      Math.cos(phase) * 2.27,
    );
  }
  const meridian = ring(2.03, 0.115, 0.07, [0.92, -0.13, 0.36], edge, 96);
  const ecliptic = ring(1.86, 0.14, 0.064, [0.52, 0.7, 0.42], brass, 108);
  const innerRail = ring(1.58, 0.055, 0.045, [-0.67, 0.13, 0.76], edge);
  ring(1.35, 0.044, 0.032, [0.25, 0.89, -0.37], bronze);
  bead(ecliptic, gunmetal, 0.19, 1.86, 0, 0);
  bead(innerRail, edge, 0.105, -1.58, 0, 0);
  bead(meridian, brass, 0.135, 2.03 * Math.sin(1.94), 0, 2.03 * Math.cos(1.94));

  const stand = new THREE.Mesh(
    turned([
      [0.02, 0],
      [0.96, 0],
      [1.05, 0.05],
      [1.04, 0.1],
      [0.98, 0.13],
      [0.94, 0.14],
      [0.92, 0.19],
      [0.8, 0.21],
      [0.78, 0.27],
      [0.69, 0.29],
      [0.63, 0.29],
      [0.52, 0.34],
      [0.3, 0.39],
      [0.22, 0.5],
      [0.19, 0.63],
      [0.22, 0.78],
      [0.32, 0.82],
      [0.32, 0.89],
      [0.19, 0.94],
      [0.015, 0.94],
    ]),
    gunmetal,
  );
  stand.position.set(0, floorY + 0.012, centerZ);
  scene.add(stand);
  occluders.push(stand);
  for (const [radius, y] of [
    [1.02, 0.087],
    [0.92, 0.177],
    [0.72, 0.275],
    [0.31, 0.858],
  ]) {
    const trim = new THREE.Mesh(band(radius, 0.023, 0.025), brass);
    trim.position.y = y;
    stand.add(trim);
  }
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.12, -1.58, centerZ),
      new THREE.Vector3(side * 0.82, -1.42, centerZ - 0.02),
      new THREE.Vector3(side * 1.52, -0.94, centerZ - 0.05),
      new THREE.Vector3(side * 1.91, 0.03, centerZ),
    ]);
    scene.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(curve, 36, 0.055, 8, false),
        bronze,
      ),
    );
    bead(scene, brass, 0.11, side * 1.91, 0.03, centerZ);
  }

  const pole = new THREE.Group();
  pole.rotation.set(0.14, 0, -0.42);
  instrument.add(pole);
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(1.04, 64, 40),
    new THREE.MeshPhongMaterial({
      map: chart,
      specular: "#9cba9d",
      shininess: 28,
      envMap: reflection,
      reflectivity: 0.16,
      combine: THREE.AddOperation,
    }),
  );
  pole.add(globe);
  occluders.push(globe);
  for (const side of [-1, 1]) {
    const pin = new THREE.Mesh(
      turned(
        [
          [0.14, 0],
          [0.16, 0.04],
          [0.12, 0.1],
          [0.078, 0.13],
          [0.056, 0.62],
          [0.108, 0.65],
          [0.108, 0.7],
          [0.065, 0.74],
          [0.045, 0.9],
          [0.01, 0.99],
        ],
        32,
      ),
      edge,
    );
    pin.position.y = side * 1.015;
    pin.rotation.z = side === 1 ? 0 : Math.PI;
    pole.add(pin);
  }
  const celestialEquator = new THREE.Mesh(band(1.044, 0.018, 0.028), brass);
  pole.add(celestialEquator);
  return { globe, instrument, meridian, ecliptic, brass, gunmetal };
}

function addPanels(
  scene: THREE.Scene,
  items: readonly SpatialWork[],
  brass: THREE.Material,
  gunmetal: THREE.Material,
  loader: THREE.TextureLoader,
) {
  const carriage = new THREE.Group();
  scene.add(carriage);
  const track = new THREE.Mesh(band(2.96, 0.045, 0.054), brass);
  track.scale.z = 0.8;
  track.position.set(0, -1.21, centerZ);
  carriage.add(track);
  const rim = new THREE.Mesh(band(2.96, 0.022, 0.028), gunmetal);
  rim.scale.z = 0.8;
  rim.position.set(0, -1.29, centerZ);
  carriage.add(rim);

  const backing = new THREE.BoxGeometry(
    panelWidth + 0.14,
    panelHeight + 0.14,
    0.12,
  );
  const plate = new THREE.BoxGeometry(
    panelWidth + 0.084,
    panelHeight + 0.084,
    0.035,
  );
  const glass = new THREE.PlaneGeometry(panelWidth, panelHeight);
  const stem = new THREE.CylinderGeometry(0.046, 0.06, 0.2, 12);
  const light = new THREE.MeshBasicMaterial({ color: "#a7ffdb" });
  const panelAspect = panelWidth / panelHeight;
  const panels = items.map((item, index) => {
    const group = new THREE.Group();
    const body = new THREE.Mesh(backing, gunmetal);
    body.userData.workIndex = index;
    const bezel = new THREE.Mesh(plate, brass);
    bezel.position.z = 0.062;
    const faceMaterial = new THREE.MeshBasicMaterial({ toneMapped: false });
    if (item.image) {
      const { props } = getImageProps({
        src: item.image,
        alt: item.title,
        width: 192,
        height: 108,
      });
      const texture = loader.load(
        props.src,
        (image) => {
          const aspect = image.image.width / image.image.height;
          image.repeat.set(
            Math.min(1, panelAspect / aspect),
            Math.min(1, aspect / panelAspect),
          );
          image.offset.set((1 - image.repeat.x) / 2, (1 - image.repeat.y) / 2);
        },
        undefined,
        () => {
          faceMaterial.map?.dispose();
          faceMaterial.map = null;
          faceMaterial.needsUpdate = true;
        },
      );
      texture.colorSpace = THREE.SRGBColorSpace;
      faceMaterial.map = texture;
    }
    const face = new THREE.Mesh(glass, faceMaterial);
    face.userData.workIndex = index;
    face.position.z = 0.082;
    const pin = new THREE.Mesh(stem, brass);
    pin.position.y = -0.55;
    group.add(body, bezel, face, pin);
    carriage.add(group);
    return { group, body, bezel, face };
  });
  return {
    panels,
    update(phase: number, viewingAngle: number, selected: number) {
      carriage.rotation.y = viewingAngle;
      for (let i = 0; i < panels.length; i++) {
        const { group, bezel, face } = panels[i];
        const angle = phase + (i / panels.length) * turn;
        const depth = Math.cos(angle);
        group.position.set(
          2.96 * Math.sin(angle),
          -0.6,
          centerZ + 2.37 * depth,
        );
        group.rotation.set(-0.095, Math.sin(angle) * 0.75, 0, "YXZ");
        bezel.material = i === selected ? light : brass;
        if (face.material.map)
          face.material.color.setScalar(0.42 + 0.58 * (0.5 + depth * 0.5));
        else face.material.color.set("#40544c");
      }
    },
    light,
  };
}

export function createObservatory(
  scene: THREE.Scene,
  items: readonly SpatialWork[],
  texturesReady: () => void,
) {
  const loading = new THREE.LoadingManager(texturesReady);
  const loader = new THREE.TextureLoader(loading);
  const reflection = studioReflection(loading);
  const chart = loader.load("/images/spatial/celestial-chart.webp");
  chart.colorSpace = THREE.SRGBColorSpace;
  scene.add(new THREE.HemisphereLight("#fff2d5", "#485954", 1.3));
  const key = new THREE.DirectionalLight("#ffe8c6", 2.45);
  key.position.set(-4, 6.2, 4.4);
  const rim = new THREE.DirectionalLight("#b6e8de", 1.52);
  rim.position.set(4, 3.5, -2.4);
  scene.add(key, rim);
  addFloor(scene);
  const dust = dustField();
  scene.add(dust);
  const occluders: THREE.Object3D[] = [];
  const { globe, instrument, meridian, ecliptic, brass, gunmetal } =
    addInstrument(scene, occluders, reflection, chart);
  const gallery = addPanels(scene, items, brass, gunmetal, loader);
  for (const { body, face } of gallery.panels) occluders.push(body, face);
  const initialMeridian = meridian.rotation.y;
  const initialEcliptic = ecliptic.rotation.y;
  return {
    rayTargets: occluders,
    update(
      phase: number,
      viewingAngle: number,
      selected: number,
      elapsed: number,
    ) {
      globe.rotation.y = -0.64 + elapsed * 0.075;
      instrument.rotation.y = Math.sin(elapsed * 0.16) * 0.14;
      meridian.rotation.y = initialMeridian + Math.sin(elapsed * 0.26) * 0.13;
      ecliptic.rotation.y = initialEcliptic + Math.sin(elapsed * 0.19) * 0.16;
      dust.rotation.y = Math.sin(elapsed * 0.06) * 0.1;
      gallery.update(phase, viewingAngle, selected);
    },
    dispose() {
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>([gallery.light]);
      const textures = new Set<THREE.Texture>([reflection]);
      scene.traverse((node) => {
        const mesh = node as THREE.Mesh;
        if (mesh.geometry) geometries.add(mesh.geometry);
        if (mesh.material) {
          for (const material of [mesh.material].flat())
            materials.add(material);
        }
      });
      for (const material of materials) {
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) textures.add(value);
        }
        material.dispose();
      }
      for (const geometry of geometries) geometry.dispose();
      for (const texture of textures) texture.dispose();
      scene.clear();
    },
  };
}
