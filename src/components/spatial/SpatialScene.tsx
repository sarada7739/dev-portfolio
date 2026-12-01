"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { createObservatory, type SpatialWork } from "./observatoryModel";

type SelectionSource = "activate" | "drag";
type Settings = { selected: number; motion: boolean };
type SceneProps = Settings & {
  items: readonly SpatialWork[];
  onSelect: (index: number, source: SelectionSource) => void;
  onReady?: (ready: boolean) => void;
};

const turn = Math.PI * 2;

function mountScene(
  canvas: HTMLCanvasElement,
  items: readonly SpatialWork[],
  initial: Settings,
  onSelect: SceneProps["onSelect"],
  onReady: (ready: boolean) => void,
) {
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!context) {
    onReady(false);
    return;
  }
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  renderer.setClearColor(0x080b0d, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 55);
  const pointer = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const step = turn / Math.max(1, items.length);
  let selected = initial.selected;
  let motion = initial.motion;
  let phase = -selected * step;
  let pitch = 0.265;
  let distance = 10;
  let width = 0;
  let height = 0;
  let frame = 0;
  let lastTime = 0;
  let elapsed = 0;
  let inView = false;
  let disposed = false;
  let lost = false;
  let notified = false;
  let imagesReady = false;
  let shadersReady = false;
  let compilation: Promise<THREE.Object3D> | undefined;
  let tappedPanel: number | undefined;
  let press: {
    id: number;
    x: number;
    y: number;
    phase: number;
    pitch: number;
    dragging: boolean;
  } | null = null;
  let model: ReturnType<typeof createObservatory>;
  try {
    model = createObservatory(scene, items, () => {
      imagesReady = true;
      schedule();
    });
  } catch (error) {
    renderer.dispose();
    throw error;
  }

  function active() {
    return (
      !disposed &&
      !lost &&
      inView &&
      !document.hidden &&
      width > 0 &&
      height > 0
    );
  }

  function schedule() {
    if (frame || compilation || !active() || (shadersReady && !imagesReady))
      return;
    frame = requestAnimationFrame(draw);
  }

  function halt() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
  }

  function draw(now: number) {
    frame = 0;
    if (!active()) return;
    const delta = lastTime ? Math.min(0.075, (now - lastTime) / 1000) : 0;
    // 待機中は30fpsに抑え、指が動いている間は画面の更新に合わせる。
    if (motion && notified && !press && lastTime && now - lastTime < 30) {
      schedule();
      return;
    }
    lastTime = now;
    const target = -selected * step;
    if (!press?.dragging) {
      const difference = Math.atan2(
        Math.sin(target - phase),
        Math.cos(target - phase),
      );
      phase += motion ? difference * -Math.expm1(-delta * 9) : difference;
    }
    if (motion) elapsed += delta;
    const yaw = Math.sin(phase) * 0.29;
    const horizontal = distance * Math.cos(pitch);
    camera.position.set(
      Math.sin(yaw) * horizontal,
      -0.1 + distance * Math.sin(pitch),
      Math.cos(yaw) * horizontal,
    );
    camera.lookAt(0, -0.1, 0);
    model.update(phase, yaw, selected, elapsed);
    try {
      if (!shadersReady) {
        // 作品画像を取得している間にGPUで材質を準備する。
        const pending = renderer.compileAsync(scene, camera);
        compilation = pending;
        lastTime = 0;
        pending.then(
          () => {
            if (compilation !== pending) return;
            compilation = undefined;
            shadersReady = true;
            schedule();
          },
          (error) => {
            if (compilation === pending) renderingFailed(error);
          },
        );
        return;
      }
      renderer.render(scene, camera);
    } catch (error) {
      renderingFailed(error);
      return;
    }
    if (!notified) {
      notified = true;
      canvas.dataset.ready = "true";
      onReady(true);
    }
    if (motion) schedule();
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    if (width === box.width && height === box.height) return;
    width = box.width;
    height = box.height;
    if (width < 1 || height < 1) {
      halt();
      return;
    }
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      1.6,
      1420 / width,
      1050 / height,
    );
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const halfAngle = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    distance = Math.max(8.9, 7.91 / (2 * halfAngle * camera.aspect) + 0.64);
    camera.updateProjectionMatrix();
    schedule();
  }

  function indexAt(event: PointerEvent): number | undefined {
    const bounds = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((event.clientY - bounds.top) / bounds.height) * 2,
    );
    ray.setFromCamera(pointer, camera);
    return ray.intersectObjects(model.rayTargets, false)[0]?.object.userData
      .workIndex;
  }

  function release() {
    if (!press) return;
    const id = press.id;
    press = null;
    canvas.style.cursor = "grab";
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }

  function begin(event: PointerEvent) {
    tappedPanel = undefined;
    if (!event.isPrimary) {
      release();
      schedule();
      return;
    }
    if (event.button !== 0 || !notified) return;
    press = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      phase,
      pitch,
      dragging: false,
    };
    canvas.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent) {
    if (!notified || !event.isPrimary) return;
    if (!press || press.id !== event.pointerId) {
      if (event.pointerType === "mouse")
        canvas.style.cursor = indexAt(event) === undefined ? "grab" : "pointer";
      return;
    }
    const dx = event.clientX - press.x;
    const dy = event.clientY - press.y;
    if (!press.dragging && Math.hypot(dx, dy) < 6) return;
    if (
      !press.dragging &&
      event.pointerType === "touch" &&
      Math.abs(dy) > Math.abs(dx)
    ) {
      release();
      return;
    }
    press.dragging = true;
    phase = press.phase + (dx / width) * 6.25;
    pitch = THREE.MathUtils.clamp(
      press.pitch + (dy / height) * 0.48,
      0.14,
      0.48,
    );
    canvas.style.cursor = "grabbing";
    schedule();
  }

  function end(event: PointerEvent) {
    if (event.pointerId !== press?.id) return;
    const { dragging, x, y } = press;
    release();
    if (event.type === "pointerup" && items.length) {
      if (dragging) {
        const nearest = Math.round(-phase / step);
        selected = ((nearest % items.length) + items.length) % items.length;
        onSelect(selected, "drag");
      } else if (Math.hypot(event.clientX - x, event.clientY - y) < 6) {
        tappedPanel = indexAt(event);
      }
    }
    schedule();
  }

  function activate(event: MouseEvent) {
    if (tappedPanel === undefined || !notified) return;
    // タッチ由来の互換マウスイベントが終わってから詳細へフォーカスを移す。
    event.preventDefault();
    selected = tappedPanel;
    tappedPanel = undefined;
    onSelect(selected, "activate");
    schedule();
  }

  function visibility() {
    if (!inView || document.hidden) {
      tappedPanel = undefined;
      halt();
      release();
    } else {
      schedule();
    }
  }

  function renderingFailed(error: unknown) {
    console.warn("立体展示の描画を終了しました。", error);
    contextLost();
  }

  function contextLost(event?: Event) {
    event?.preventDefault();
    lost = true;
    compilation = undefined;
    shadersReady = false;
    notified = false;
    delete canvas.dataset.ready;
    halt();
    release();
    onReady(false);
  }

  function restored() {
    lost = false;
    schedule();
  }

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    visibility();
  });
  const sizing = new ResizeObserver(resize);
  observer.observe(canvas);
  sizing.observe(canvas);
  resize();
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  canvas.addEventListener("pointerdown", begin, options);
  canvas.addEventListener("pointermove", move, options);
  canvas.addEventListener("pointerup", end, options);
  canvas.addEventListener("pointercancel", end, options);
  canvas.addEventListener("lostpointercapture", end, options);
  canvas.addEventListener("click", activate, options);
  canvas.addEventListener("webglcontextlost", contextLost, options);
  canvas.addEventListener("webglcontextrestored", restored, options);
  document.addEventListener("visibilitychange", visibility, options);

  return {
    update(settings: Settings) {
      const changed = selected !== settings.selected;
      selected = settings.selected;
      motion = settings.motion;
      if (changed) release();
      halt();
      schedule();
    },
    dispose() {
      disposed = true;
      compilation = undefined;
      halt();
      observer.disconnect();
      sizing.disconnect();
      listeners.abort();
      release();
      model.dispose();
      renderer.dispose();
      // Strict Modeは同じcanvasを再利用するため、DOMから離れた実体だけコンテキストを解放する。
      if (!canvas.isConnected && !context.isContextLost())
        renderer.forceContextLoss();
    },
  };
}

export default function SpatialScene({
  items,
  selected,
  motion,
  onSelect,
  onReady,
}: SceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<ReturnType<typeof mountScene>>(undefined);
  const settingsRef = useRef({ selected, motion });
  const callbacks = useRef({ onSelect, onReady });

  useEffect(() => {
    callbacks.current = { onSelect, onReady };
  }, [onSelect, onReady]);

  useEffect(() => {
    settingsRef.current = { selected, motion };
    sceneRef.current?.update(settingsRef.current);
  }, [selected, motion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      sceneRef.current = mountScene(
        canvas,
        items,
        settingsRef.current,
        (index, source) => callbacks.current.onSelect(index, source),
        (ready) => callbacks.current.onReady?.(ready),
      );
    } catch (error) {
      console.warn("立体展示を初期化できませんでした。", error);
      callbacks.current.onReady?.(false);
    }
    return () => {
      sceneRef.current?.dispose();
      sceneRef.current = undefined;
    };
  }, [items]);

  return (
    <canvas
      ref={canvasRef}
      className="spatial-scene"
      aria-hidden="true"
      style={{
        display: "block",
        width: "100%",
        height: "100%",
        touchAction: "pan-y pinch-zoom",
        cursor: "grab",
      }}
    />
  );
}
