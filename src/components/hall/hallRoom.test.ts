import { describe, expect, it, vi } from "vitest";
import {
  type InstancedMesh,
  PerspectiveCamera,
  Raycaster,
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
