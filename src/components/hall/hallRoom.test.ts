import { describe, expect, it, vi } from "vitest";
import {
  CylinderGeometry,
  InstancedMesh,
  Mesh,
  PerspectiveCamera,
  Raycaster,
  RingGeometry,
  Scene,
  Vector2,
  Vector3,
} from "three";
import { buildRoom, printCenterY } from "./hallRoom";

// GPUと画像の読み込みを省き、実際の額と壁で視界と選択判定を照合する。
vi.mock("./hallTextures", async () => {
  const { Texture } = await import("three");
  const map = () => new Texture();
  return {
    wallTexture: map,
    floorTexture: map,
    brassTexture: map,
    lightTexture: map,
    shadowTexture: map,
    exhibitTextures: () => ({ artMap: map(), labelMap: map() }),
    yieldToBrowser: () => Promise.resolve(),
  };
});

describe("回廊の描画対象", () => {
  it("壁と床の描画範囲が円周の継ぎ目をまたいでも、手前の面が欠けない", async () => {
    const scene = new Scene();
    const room = await buildRoom(
      scene,
      [{ title: "展示", image: "", meta: "" }],
      1,
      new AbortController().signal,
      1,
    );
    const surfaces = scene.children.filter(
      (obj): obj is Mesh =>
        obj instanceof Mesh &&
        !(obj instanceof InstancedMesh) &&
        (obj.geometry instanceof CylinderGeometry ||
          obj.geometry instanceof RingGeometry),
    );
    const camera = new PerspectiveCamera(56, 1.8, 0.05, 100);
    const ray = new Raycaster();
    const sample = () => {
      const hits = [];
      for (const x of [-1, -0.4, 0, 0.4, 1]) {
        for (const y of [-1, -0.35, 0]) {
          ray.setFromCamera(new Vector2(x, y), camera);
          const hit = ray.intersectObjects(surfaces, false)[0];
          hits.push([hit.object.id, hit.distance]);
        }
      }
      return hits;
    };
    for (let i = 0; i < 24; i++) {
      const angle = (i * Math.PI) / 12;
      const x = Math.cos(angle),
        z = Math.sin(angle);
      camera.position.set(15.6 * x, 1.92, 15.6 * z);
      camera.lookAt(
        camera.position
          .clone()
          .add(new Vector3(z - 0.3 * x, -0.12, -x - 0.3 * z)),
      );
      camera.updateMatrixWorld();
      for (const { geometry } of surfaces) geometry.setDrawRange(0, Infinity);
      const all = sample();
      room.updateVisibility(camera);
      expect(sample()).toEqual(all);
    }
  });

  it("両壁を一周しても、正面の作品と選択判定が一致する", async () => {
    const items = Array.from({ length: 8 }, (_, index) => ({
      title: String(index),
      image: "",
      meta: "",
    }));
    const room = await buildRoom(
      new Scene(),
      items,
      1,
      new AbortController().signal,
      1,
    );
    const camera = new PerspectiveCamera(56, 1.6, 0.05, 100);
    const ray = new Raycaster();
    const center = new Vector2();
    const frames = [...room.outer, ...room.inner];
    for (const frame of frames) {
      const target = new Vector3(0, printCenterY, 0).applyMatrix4(frame.matrix);
      camera.position.set(
        15.6 * Math.cos(frame.angle),
        printCenterY,
        15.6 * Math.sin(frame.angle),
      );
      camera.lookAt(target);
      camera.updateMatrixWorld();
      room.updateVisibility(camera);
      ray.setFromCamera(center, camera);
      const hit = ray.intersectObjects<InstancedMesh>(
        room.printMeshes,
        false,
      )[0];
      expect(room.frameLookup.get(hit.object)?.[hit.instanceId!]).toBe(frame);
      expect(
        room.printMeshes.reduce((sum, mesh) => sum + mesh.count, 0),
      ).toBeLessThan(frames.length / 2);
    }
  });
});
