"use client";

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type KeyboardEvent,
} from "react";

type Scene = typeof import("./SpatialScene").default;
type GalleryProps = Pick<ComponentProps<Scene>, "items"> & { author: string };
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
  const [SceneView, setSceneView] = useState<Scene | null>(null);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [selected, setSelected] = useState(0);
  const detailsLink = useRef<HTMLAnchorElement>(null);
  const reduced = useSyncExternalStore(
    subscribeMotion,
    prefersReducedMotion,
    serverReducedMotion,
  );
  const current = items[selected];
  const ready = available === true;

  useEffect(() => {
    let active = true;
    let frame = 0;

    async function loadScene() {
      try {
        const { default: View } = await import("./SpatialScene");
        if (active) setSceneView(() => View);
      } catch {
        if (active) setAvailable(false);
      }
    }

    // 初期画像の読み込みを優先し、その後のフレームで3Dの準備を始める。
    function afterLoad() {
      frame = requestAnimationFrame(loadScene);
    }
    if (document.readyState === "complete") afterLoad();
    else window.addEventListener("load", afterLoad, { once: true });
    return () => {
      active = false;
      window.removeEventListener("load", afterLoad);
      cancelAnimationFrame(frame);
    };
  }, []);

  function choose(index: number) {
    setSelected((index + items.length) % items.length);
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
          <a href="#catalog" className="spatial-catalog-link">
            作品一覧へ
          </a>
        </div>
      </div>
      <div className="spatial-exhibit">
        <div
          className="spatial-stage"
          id="orbital-stage"
          data-ready={ready}
          aria-busy={SceneView !== null && available === null}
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
          {available === false && selected !== 0 && current.image && (
            <div className="spatial-fallback">
              <Image
                src={current.image}
                alt={`${current.title}の作品画像`}
                fill
                sizes="(min-width: 47.5rem) 48vw, 85vw"
              />
            </div>
          )}
          {SceneView && (
            <div className="spatial-live">
              <SceneView
                items={items}
                selected={selected}
                motion={!reduced}
                onReady={setAvailable}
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
