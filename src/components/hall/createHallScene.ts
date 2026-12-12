import {
  Color,
  Fog,
  InstancedMesh,
  Mesh,
  NoToneMapping,
  PerspectiveCamera,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type MeshBasicMaterial,
  type Texture,
} from "three";
import {
  buildRoom,
  innerRadius,
  outerRadius,
  printCenterY,
  projectedPrint,
  stepAngle,
  type Frame,
} from "./hallRoom";
import { yieldToBrowser, type HallItem } from "./hallTextures";

type Callbacks = {
  onFocus: (index: number | null) => void;
  onOpen: (index: number, rect: DOMRect) => void;
  onHover: (point: { x: number; y: number; index: number } | null) => void;
  onReady: () => void;
  onFail: () => void;
};

type Pose = {
  angle: number;
  radius: number;
  yaw: number;
  y: number;
  pitch: number;
};
type Glide = { from: Pose; to: Pose; elapsed: number; entering: boolean };
type Gesture = {
  id: number;
  x: number;
  y: number;
  angle: number;
  dragged: boolean;
  steppingBack: boolean;
};
const smallQuery =
  "(max-width:819px),(orientation:portrait) and (max-width:1100px),(orientation:landscape) and (max-height:500px)";
const angleDelta = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

function disposeMeshes(scene: Scene) {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  scene.traverse((mesh) => {
    if (!(mesh instanceof Mesh)) return;
    if (mesh instanceof InstancedMesh) mesh.dispose();
    geometries.add(mesh.geometry);
    for (const material of ([] as Material[]).concat(mesh.material)) {
      materials.add(material);
      const texture = (material as MeshBasicMaterial).map;
      if (texture) textures.add(texture);
    }
  });
  for (const texture of textures) texture.dispose();
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  scene.clear();
}

export function createHallScene(
  host: HTMLElement,
  items: HallItem[],
  callbacks: Callbacks,
) {
  const scene = new Scene();
  scene.background = new Color("#26232c");
  scene.fog = new Fog("#26232c", 10, 46);
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "display:block;width:100%;height:100%;touch-action:none;cursor:grab";
  let display: WebGLRenderer | undefined;
  let room: Awaited<ReturnType<typeof buildRoom>> | undefined;
  let context: WebGL2RenderingContext | null = null;
  let pendingFocus: number | null = null;
  host.appendChild(canvas);
  const camera = new PerspectiveCamera(56, 1, 0.05, 100);
  const ray = new Raycaster();
  const pointer = new Vector2();
  const small = matchMedia(smallQuery);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const listeners = new AbortController();
  const signal = listeners.signal;
  let portrait = false;
  let target = 0.14;
  let pose = walk(target);
  let glide: Glide | null = null;
  let focused: Frame | null = null;
  let gesture: Gesture | null = null;
  let lastPointer: { x: number; y: number } | null = null;
  let hover: Parameters<Callbacks["onHover"]>[0] = null;
  let active = true;
  let dead = false;
  let failed = false;
  let started = false;
  let interacted = false;
  let frameRequest = 0;
  let lastTime = 0;
  let wheelRetreatUntil = 0;
  let viewportWidth = 0;
  let viewportHeight = 0;

  function offset() {
    return 0.14 + (portrait ? 0.9 * stepAngle : 0);
  }
  function walk(angle: number): Pose {
    return {
      angle,
      radius: portrait ? 15.4 : 15.6,
      yaw: portrait ? -0.42 : -0.3,
      y: portrait ? 1.9 : 1.92,
      pitch: portrait ? -0.1 : -0.12,
    };
  }
  function viewing(frame: Frame): Pose {
    const distance = portrait ? 5.2 : 4.26;
    return {
      angle: pose.angle + angleDelta(pose.angle, frame.angle),
      radius: frame.outer ? outerRadius - distance : innerRadius + distance,
      yaw: ((frame.outer ? 1 : -1) * Math.PI) / 2,
      y: printCenterY - (portrait ? 1.05 : 0.52),
      pitch: 0,
    };
  }
  function placeCamera() {
    const cos = Math.cos(pose.angle);
    const sin = Math.sin(pose.angle);
    const along = Math.cos(pose.yaw);
    const across = Math.sin(pose.yaw);
    camera.position.set(pose.radius * cos, pose.y, pose.radius * sin);
    camera.lookAt(
      camera.position.x + along * sin + across * cos,
      pose.y + pose.pitch,
      camera.position.z - along * cos + across * sin,
    );
    camera.updateMatrixWorld();
    room?.updateVisibility(camera);
  }
  function requestFrame() {
    if (
      frameRequest ||
      dead ||
      failed ||
      !active ||
      !started ||
      document.hidden
    )
      return;
    frameRequest = requestAnimationFrame(render);
  }
  function cancelFrame() {
    cancelAnimationFrame(frameRequest);
    frameRequest = 0;
    lastTime = 0;
  }
  function fail() {
    if (dead || failed) return;
    failed = true;
    listeners.abort();
    cancelFrame();
    canvas.style.visibility = "hidden";
    setHover(null);
    callbacks.onFail();
  }
  function resize() {
    const { width, height } = host.getBoundingClientRect();
    if (width <= 0 || height <= 0 || dead || failed || !display) return;
    if (width === viewportWidth && height === viewportHeight) return;
    viewportWidth = width;
    viewportHeight = height;
    const previousOffset = offset();
    portrait = small.matches && width < height;
    camera.aspect = width / height;
    camera.fov = width < height ? 70 : 56;
    camera.updateProjectionMatrix();
    display.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    display.setSize(width, height, false);
    if (focused) {
      pose = viewing(focused);
    } else {
      target += offset() - previousOffset;
      pose = walk(pose.angle + offset() - previousOffset);
    }
    glide = null;
    requestFrame();
  }
  function pick(x: number, y: number) {
    const rect = canvas.getBoundingClientRect();
    if (!room || !started || !rect.width || !rect.height) return null;
    pointer.set(
      ((x - rect.left) / rect.width) * 2 - 1,
      1 - ((y - rect.top) / rect.height) * 2,
    );
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects<InstancedMesh>(room.printMeshes, false)[0];
    if (!hit || hit.instanceId === undefined) return null;
    // 額とカメラは外壁の内側にある。内壁に届きうる視線だけを壁の三角形と照合する。
    const { origin, direction } = ray.ray;
    const horizontal = direction.x ** 2 + direction.z ** 2;
    const nearest = horizontal
      ? -(origin.x * direction.x + origin.z * direction.z) / horizontal
      : 0;
    const t = Math.min(hit.distance, Math.max(0, nearest));
    if (
      (origin.x + direction.x * t) ** 2 + (origin.z + direction.z * t) ** 2 <=
      innerRadius ** 2
    ) {
      const wall = ray.intersectObject(room.innerWall, false)[0];
      if (wall && wall.distance < hit.distance - 0.02) return null;
    }
    return room.frameLookup.get(hit.object)?.[hit.instanceId] ?? null;
  }
  function screenRect(frame: Frame) {
    const viewport = canvas.getBoundingClientRect();
    return projectedPrint(frame, (point) => {
      point.project(camera);
      return {
        x: viewport.left + ((point.x + 1) * viewport.width) / 2,
        y: viewport.top + ((1 - point.y) * viewport.height) / 2,
      };
    });
  }
  function setHover(point: typeof hover) {
    if (
      hover?.x === point?.x &&
      hover?.y === point?.y &&
      hover?.index === point?.index
    )
      return;
    hover = point;
    callbacks.onHover(point);
  }
  function updateHover() {
    if (!active || gesture?.dragged || !started) {
      setHover(null);
      return;
    }
    const hit = lastPointer && pick(lastPointer.x, lastPointer.y);
    const cursor = hit ? "pointer" : "grab";
    if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
    setHover(
      hit && lastPointer && !focused && !glide
        ? { ...lastPointer, index: hit.index }
        : null,
    );
  }
  function render(time: number) {
    frameRequest = 0;
    if (dead || failed || !active || document.hidden || !display) return;
    const dt = lastTime ? (time - lastTime) / 1000 : 0;
    lastTime = time;
    let moving = false;
    if (glide) {
      glide.elapsed += dt;
      const progress = motion.matches
        ? 1
        : Math.min(glide.elapsed / (glide.entering ? 1.4 : 0.95), 1);
      const p = 1 - progress;
      const ease = (power: number) =>
        glide!.entering
          ? progress === 1
            ? 1
            : 1 - 2 ** (-10 * progress)
          : 1 - p ** power;
      for (const key of ["angle", "radius", "yaw", "y", "pitch"] as const) {
        const weight = ease(key === "angle" ? 4 : key === "yaw" ? 2 : 3);
        pose[key] =
          glide.from[key] + (glide.to[key] - glide.from[key]) * weight;
      }
      if (progress === 1) glide = null;
      else moving = true;
    } else if (!focused) {
      const delta = target - pose.angle;
      if (motion.matches || Math.abs(delta) < 0.000015) pose.angle = target;
      else {
        pose.angle += delta * (1 - Math.exp(-dt / 0.36));
        moving = true;
      }
    }
    placeCamera();
    try {
      display.render(scene, camera);
    } catch {
      fail();
      return;
    }
    updateHover();
    if (moving) requestFrame();
    else lastTime = 0;
  }

  function transition(destination: Pose, entering = false) {
    glide = { from: { ...pose }, to: destination, elapsed: 0, entering };
    if (motion.matches) {
      pose = destination;
      glide = null;
      placeCamera();
    }
    requestFrame();
  }
  function focusFrame(frame: Frame) {
    interacted = true;
    focused = frame;
    callbacks.onFocus(frame.index);
    setHover(null);
    transition(viewing(frame));
  }
  function back() {
    if (!focused || dead || failed) return;
    target = pose.angle + offset();
    focused = null;
    callbacks.onFocus(null);
    setHover(null);
    transition(walk(target));
  }
  function interruptEntrance() {
    interacted = true;
    if (glide?.entering) {
      pose = walk(pose.angle);
      glide = null;
    }
  }
  function step(direction: number) {
    if (!active || dead || failed) return;
    interruptEntrance();
    if (focused) return back();
    if (glide) return;
    target =
      (Math.round((target - offset()) / stepAngle) - Math.sign(direction)) *
        stepAngle +
      offset();
    requestFrame();
  }
  function focus(index: number) {
    if (dead || failed) return;
    if (!room || !started) {
      pendingFocus = index;
      return;
    }
    // 連続鑑賞では壁をまたいでカメラが反転しないよう、同じ壁の近い額を優先する。
    const sameWall = focused && !focused.outer ? room.inner : room.outer;
    const nearby = sameWall.filter((frame) => frame.index === index);
    const copies = nearby.length
      ? nearby
      : room.outer.filter((frame) => frame.index === index);
    if (!copies.length) return;
    focusFrame(
      copies.reduce((nearest, frame) =>
        Math.abs(angleDelta(pose.angle, frame.angle)) <
        Math.abs(angleDelta(pose.angle, nearest.angle))
          ? frame
          : nearest,
      ),
    );
  }
  function setActive(value: boolean) {
    if (dead || failed || value === active) return;
    active = value;
    if (active) requestFrame();
    else {
      cancelFrame();
      gesture = null;
      lastPointer = null;
      setHover(null);
    }
  }

  canvas.addEventListener(
    "wheel",
    (event) => {
      if (!active) return;
      event.preventDefault();
      interruptEntrance();
      if (focused) {
        back();
        wheelRetreatUntil = performance.now() + 950;
        return;
      }
      if (glide || performance.now() < wheelRetreatUntil) return;
      const unit =
        event.deltaMode === 1
          ? 33
          : event.deltaMode === 2
            ? host.clientHeight
            : 1;
      target -= event.deltaY * unit * 0.0016;
      requestFrame();
    },
    { passive: false, signal },
  );
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (!active || !event.isPrimary || event.button !== 0 || gesture) return;
      interruptEntrance();
      gesture = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        angle: target,
        dragged: false,
        steppingBack: false,
      };
      canvas.setPointerCapture(event.pointerId);
    },
    { signal },
  );
  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (!active || !event.isPrimary) return;
      lastPointer =
        event.pointerType === "touch"
          ? null
          : { x: event.clientX, y: event.clientY };
      if (!gesture || gesture.id !== event.pointerId) {
        updateHover();
        return;
      }
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if (!gesture.dragged && Math.hypot(dx, dy) <= 6) return;
      gesture.dragged = true;
      canvas.style.cursor = "grabbing";
      setHover(null);
      if (focused) {
        gesture.steppingBack = true;
        return back();
      }
      if (gesture.steppingBack || glide) return;
      target =
        gesture.angle +
        (Math.abs(dx) > Math.abs(dy) ? dx : dy) *
          (small.matches ? 0.0042 : 0.0022);
      requestFrame();
    },
    { signal },
  );
  canvas.addEventListener(
    "pointerup",
    (event) => {
      if (!gesture || gesture.id !== event.pointerId) return;
      const click = !gesture.dragged;
      gesture = null;
      if (canvas.hasPointerCapture(event.pointerId))
        canvas.releasePointerCapture(event.pointerId);
      if (click && active) {
        const frame = pick(event.clientX, event.clientY);
        if (frame && focused === frame && !glide)
          callbacks.onOpen(frame.index, screenRect(frame));
        else if (frame && frame !== focused) focusFrame(frame);
        else if (!frame) back();
      }
      updateHover();
    },
    { signal },
  );
  canvas.addEventListener(
    "lostpointercapture",
    () => {
      gesture = null;
      updateHover();
    },
    { signal },
  );
  canvas.addEventListener(
    "pointerleave",
    () => {
      lastPointer = null;
      updateHover();
    },
    { signal },
  );
  canvas.addEventListener("webglcontextlost", fail, { signal });
  document.addEventListener(
    "visibilitychange",
    () => (document.hidden ? cancelFrame() : requestFrame()),
    { signal },
  );
  motion.addEventListener("change", requestFrame, { signal });
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  function start() {
    if (started || dead || failed) return;
    started = true;
    if (pendingFocus !== null) {
      focus(pendingFocus);
      pendingFocus = null;
    } else if (!interacted) {
      const end = walk(target);
      pose = { ...end, angle: end.angle + 0.16, radius: end.radius - 0.35 };
      transition(end, true);
    }
    requestFrame();
    callbacks.onReady();
  }
  let failSafe = 0;
  const deadline = new Promise<void>((resolve) => {
    failSafe = window.setTimeout(resolve, 4000);
  });
  const fontsReady = Promise.allSettled([
    document.fonts.ready,
    document.fonts.load('500 58px "Newsreader"', "Masato Goto"),
    document.fonts.load('italic 400 54px "Newsreader"', "Nisoine"),
    document.fonts.load('400 30px "DM Mono"', "PROJECT 2026"),
  ]);
  const decoded: (HTMLImageElement | undefined)[] = [];
  const assets = items.map(async (item, index) => {
    if (item.image) {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.decoding = "async";
      image.src = item.image;
      // 元画像を取得できない作品も、紙面の作品名と壁の銘板で識別できる。
      decoded[index] = await image.decode().then(
        () => image,
        () => undefined,
      );
    }
    await fontsReady;
  });

  async function prepare() {
    if (!items.length) throw new Error("展示する作品がありません。");
    await yieldToBrowser(signal);
    context = canvas.getContext("webgl2", { alpha: false, antialias: true });
    if (!context) throw new Error("回廊に必要なWebGLを開始できませんでした。");
    await yieldToBrowser(signal);
    const renderer = new WebGLRenderer({
      canvas,
      context,
      antialias: true,
      alpha: false,
    });
    display = renderer;
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = NoToneMapping;
    resize();

    await yieldToBrowser(signal);
    // 額が大きく映る高解像度の横画面だけ、初期化時に文字と画像の解像度を上げる。
    const posterScale =
      canvas.height >= 1440 && canvas.width >= canvas.height ? 1.5 : 1;
    const built = await buildRoom(
      scene,
      items,
      renderer.capabilities.getMaxAnisotropy(),
      signal,
      posterScale,
    );
    room = built;
    await yieldToBrowser(signal);
    const programs = renderer.compileAsync(scene, camera);
    for (const map of built.roomMaps) {
      await yieldToBrowser(signal);
      renderer.initTexture(map);
    }

    async function paint(index: number) {
      const art = built.artwork[index];
      await yieldToBrowser(signal);
      art.paint(decoded[index]);
      await yieldToBrowser(signal);
      renderer.initTexture(art.artMap);
      await yieldToBrowser(signal);
      renderer.initTexture(art.labelMap);
      requestFrame();
    }
    await Promise.all(
      assets.map(async (asset, index) => {
        const complete = await Promise.race([
          asset.then(() => true),
          deadline.then(() => false),
        ]);
        await paint(index);
        if (!complete) {
          void asset.then(() => paint(index)).catch(fail);
        }
      }),
    );
    await programs;
    signal.throwIfAborted();
    clearTimeout(failSafe);
    start();
  }
  void prepare().catch(fail);

  function dispose() {
    if (dead) return;
    dead = true;
    listeners.abort();
    observer.disconnect();
    clearTimeout(failSafe);
    cancelFrame();
    disposeMeshes(scene);
    display?.dispose();
    if (context && !context.isContextLost())
      context.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  }
  return { step, back, focus, setActive, dispose };
}
