"use client";

import Image from "next/image";
import {
  useCallback,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type KeyboardEvent,
} from "react";

type Scene = typeof import("./SpatialScene").default;
type GalleryProps = Pick<ComponentProps<Scene>, "items"> & { author: string };
type Display = "poster" | "loading" | "ready" | "unavailable";
const motionQuery = "(prefers-reduced-motion: reduce)";
const poster = "/images/spatial/gallery.webp";

function subscribeMotion(notify: () => void) {
  const media = matchMedia(motionQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

const prefersReducedMotion = () => matchMedia(motionQuery).matches;
const serverReducedMotion = () => true;
const number = (value: number) => String(value).padStart(2, "0");

export default function SpatialGallery({ items, author }: GalleryProps) {
  const [scene, setScene] = useState<{ View: Scene; attempt: number } | null>(
    null,
  );
  const [display, setDisplay] = useState<Display>("poster");
  const [selected, setSelected] = useState(0);
  const [paused, setPaused] = useState(false);
  const detailsLink = useRef<HTMLAnchorElement>(null);
  const reduced = useSyncExternalStore(
    subscribeMotion,
    prefersReducedMotion,
    serverReducedMotion,
  );
  const moving = !paused && !reduced;
  const current = items[selected];
  const ready = display === "ready";

  const sceneReady = useCallback((available: boolean) => {
    setDisplay(available ? "ready" : "unavailable");
  }, []);

  async function startScene() {
    setDisplay("loading");
    try {
      const { default: View } = await import("./SpatialScene");
      setScene((previous) => ({ View, attempt: (previous?.attempt ?? 0) + 1 }));
    } catch {
      sceneReady(false);
    }
  }

  function choose(index: number) {
    setSelected((index + items.length) % items.length);
    if (display === "poster") void startScene();
  }

  function keyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const index = {
      ArrowLeft: selected - 1,
      ArrowRight: selected + 1,
      Home: 0,
      End: items.length - 1,
    }[event.key];
    if (index === undefined) return;
    event.preventDefault();
    choose(index);
  }

  let action = "3D展示を開始";
  if (display === "loading") action = "3D展示を読み込み中";
  if (display === "unavailable") action = "3D展示を再試行";
  if (ready)
    action = reduced
      ? "自動回転は停止中"
      : moving
        ? "自動回転を停止"
        : "自動回転を再開";

  return (
    <section
      className="spatial-wrap spatial-hero"
      aria-labelledby="spatial-title"
    >
      <div className="spatial-intro">
        <div className="spatial-copy">
          <p className="spatial-byline" lang="en">
            {author}
          </p>
          <h1 id="spatial-title" lang="en">
            <span>ORBITAL</span> <span>GALLERY</span>
          </h1>
          <p className="spatial-description">
            個人でつくったゲーム、アプリ、開発ツールを展示しています。
          </p>
        </div>
        <div className="spatial-actions">
          <div className="spatial-action-row">
            <button
              type="button"
              className="spatial-primary spatial-js"
              aria-disabled={
                display === "loading" || (ready && reduced) || undefined
              }
              aria-controls="orbital-stage"
              onClick={() => {
                if (display === "loading" || (ready && reduced)) return;
                if (ready) setPaused((previous) => !previous);
                else void startScene();
              }}
            >
              <span
                className={ready && moving ? "spatial-pause" : "spatial-play"}
                aria-hidden="true"
              />
              {action}
            </button>
            <a href="#catalog" className="spatial-catalog-link">
              作品一覧へ <span aria-hidden="true">↓</span>
            </a>
          </div>
          <p className="spatial-help" role="status">
            {ready && "左右にドラッグで回転。手前の作品を押すと詳細へ。"}
            {display === "unavailable" &&
              "この環境では3D展示を表示できません。下の一覧から作品をご覧ください。"}
          </p>
        </div>
      </div>
      <div className="spatial-exhibit">
        <div
          className="spatial-stage"
          id="orbital-stage"
          data-ready={ready}
          aria-busy={display === "loading"}
        >
          <Image
            className="spatial-poster"
            src={poster}
            alt="真鍮の環に作品パネルを配した立体の観測機"
            aria-hidden={ready}
            fill
            preload
            sizes="(min-width: 100rem) 860px, (min-width: 47.5rem) 57vw, 100vw"
          />
          {display === "unavailable" && selected !== 0 && current.image && (
            <div className="spatial-fallback">
              <Image
                src={current.image}
                alt={`${current.title}の作品画像`}
                fill
                sizes="(min-width: 47.5rem) 48vw, 85vw"
              />
            </div>
          )}
          {scene && (
            <div className="spatial-live">
              <scene.View
                key={scene.attempt}
                items={items}
                selected={selected}
                motion={moving}
                onReady={sceneReady}
                onSelect={(index, source) => {
                  if (source === "activate" && index === selected)
                    detailsLink.current?.click();
                  else setSelected(index);
                }}
              />
            </div>
          )}
        </div>
        <div
          className="spatial-selection"
          role="group"
          aria-label="展示する作品を選択"
          onKeyDown={keyboard}
        >
          <span className="spatial-count" aria-hidden="true">
            <b>{number(selected + 1)}</b>
            <span>/</span>
            {number(items.length)}
          </span>
          <a
            href={`#${current.id}`}
            ref={detailsLink}
            className="spatial-selected"
            aria-label={`${current.title}の詳細へ`}
          >
            {current.title}
            <span aria-hidden="true">↘</span>
          </a>
          {items.length > 1 && (
            <div className="spatial-pager spatial-js">
              <button
                type="button"
                aria-label="前の作品"
                onClick={() => choose(selected - 1)}
              >
                ←
              </button>
              <button
                type="button"
                aria-label="次の作品"
                onClick={() => choose(selected + 1)}
              >
                →
              </button>
            </div>
          )}
          <span className="sr-only" role="status">
            {items.length}件中{selected + 1}件目、{current.title}
          </span>
        </div>
      </div>
    </section>
  );
}
