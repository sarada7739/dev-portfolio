"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { Icon, type HallItem } from "./HallArt";
import { WorkCard, WorkDetail } from "./HallCatalogue";
import HallSaved, { useSavedWorks } from "./HallSaved";
import type { createHallScene } from "./createHallScene";

type Screen = "gallery" | "list" | "detail";
type Scene = ReturnType<typeof createHallScene>;
type Props = { items: HallItem[]; author: string };

export default function HallExperience({ items, author }: Props) {
  const [screen, setScreen] = useState<Screen>("gallery");
  const [drawer, setDrawer] = useState(false);
  const [focus, setFocus] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState<{ index: number; from?: DOMRect }>({
    index: 0,
  });
  const { saved, setSaved } = useSavedWorks();
  const knownSaved = saved.filter((id) => items.some((item) => item.id === id));
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const listTitle = useRef<HTMLHeadingElement>(null);
  const brand = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const triggerFocus = useRef(false);
  const lastIndex = useRef(0);
  const desiredFocus = useRef<number | null>(null);
  useEffect(() => {
    const heading = title.current;
    if (!heading) return;
    const measure = () =>
      heading.parentElement?.style.setProperty(
        "--headline-width",
        heading.getBoundingClientRect().width + "px",
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(heading);
    return () => observer.disconnect();
  }, []);
  const openWork = useCallback((index: number, from?: DOMRect) => {
    lastIndex.current = index;
    setDetail({ index, from });
    setScreen("detail");
    setDrawer(false);
  }, []);

  const syncScene = useEffectEvent((current: Scene) => {
    current.setActive(screen === "gallery" && !drawer);
    if (desiredFocus.current !== null) {
      current.focus(desiredFocus.current);
      desiredFocus.current = null;
    }
  });
  useEffect(() => {
    let cancelled = false;
    let frame = 0;
    const fail = () => {
      if (!cancelled) setFailed(true);
    };
    async function start() {
      try {
        const { createHallScene } = await import("./createHallScene");
        if (cancelled || !host.current) return;
        scene.current = createHallScene(host.current, items, {
          onFocus: (index) => {
            if (cancelled) return;
            setFocus(index);
            if (index !== null) lastIndex.current = index;
          },
          onOpen: openWork,
          onReady: () => {
            if (!cancelled) {
              setReady(true);
              setFailed(false);
            }
          },
          onFail: fail,
          onHover: (pos) => {
            if (!pill.current) return;
            pill.current.dataset.visible = String(!!pos);
            if (!pos) return;
            pill.current.style.left = pos.x + "px";
            pill.current.style.top = pos.y + "px";
          },
        });
        syncScene(scene.current);
      } catch {
        fail();
      }
    }
    // 静止画の描画を先に済ませ、回廊の準備が終わるまでも一覧を利用できるようにする。
    const schedule = () => {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(start);
      });
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener("load", schedule);
      cancelAnimationFrame(frame);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [items, openWork]);

  useEffect(() => {
    if (scene.current) syncScene(scene.current);
  }, [screen, drawer]);

  useEffect(() => {
    if (screen === "list") {
      if (triggerFocus.current) search.current?.focus();
      else listTitle.current?.focus({ preventScroll: true });
      triggerFocus.current = false;
    }
  }, [screen]);

  function showList(focusSearch = false) {
    triggerFocus.current = focusSearch;
    if (!focusSearch) setQuery("");
    setScreen("list");
    setDrawer(false);
    if (focusSearch) search.current?.focus();
  }
  function showGallery() {
    if (failed && screen !== "gallery") {
      setScreen("gallery");
    } else if (screen !== "gallery") {
      desiredFocus.current = lastIndex.current;
      setScreen("gallery");
    } else scene.current?.back();
    setDrawer(false);
    brand.current?.focus({ preventScroll: true });
  }
  function step(direction: number) {
    if (scene.current && !failed) scene.current.step(direction);
    else if (failed) showList();
  }
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (drawer || event.defaultPrevented || event.isComposing) return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      showList(true);
      return;
    }
    if (event.key === "Escape") {
      if (screen !== "gallery") showGallery();
      else scene.current?.back();
      return;
    }
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      screen !== "gallery"
    )
      return;
    const direction: Record<string, number> = {
      ArrowDown: 1,
      ArrowRight: 1,
      ArrowUp: -1,
      ArrowLeft: -1,
    };
    if (direction[event.key]) {
      event.preventDefault();
      step(direction[event.key]);
    }
  });
  useEffect(() => {
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const results = items
    .map((item, index) => ({ item, index }))
    .filter(({ item }) =>
      (item.title + " " + item.description)
        .toLocaleLowerCase()
        .includes(normalizedQuery),
    );
  const toggle = (active: "gallery" | "list") => (
    <div className="hall-toggle" role="group" aria-label="展示方法">
      <button aria-pressed={active === "gallery"} onClick={showGallery}>
        GALLERY
      </button>
      <button aria-pressed={active === "list"} onClick={() => showList()}>
        LIST
      </button>
    </div>
  );
  return (
    <main
      className="hall"
      data-screen={screen}
      data-ready={ready}
      data-failed={failed}
    >
      <button className="hall-skip" onClick={() => showList()}>
        作品一覧へ移動
      </button>
      <header className="hall-nav" aria-label="回廊ナビゲーション">
        <button
          className="hall-brand"
          onClick={showGallery}
          ref={brand}
          aria-label={`${author}の回廊へ`}
        >
          <Icon name="lantern" />
          {author}
        </button>
        <nav aria-label="展示・作者">
          <button onClick={showGallery}>Index</button>
          <button onClick={() => showList()}>Works</button>
          <Link href="/#how-i-work" prefetch={false}>
            About
          </Link>
          <Link href="/#contact" prefetch={false}>
            Contact
          </Link>
        </nav>
        <div className="hall-tools">
          <button
            className="hall-search-button"
            onClick={() => showList(true)}
            aria-label="作品を検索"
          >
            <Icon name="search" />
            <span>Search works…</span>
            <kbd>⌘K</kbd>
          </button>
          <a className="hall-tool" href="/versions" aria-label="バージョン一覧">
            <Icon name="versions" />
          </a>
          <button
            className="hall-tool"
            onClick={() => setDrawer(true)}
            aria-label={`保存リストを開く（${knownSaved.length}件）`}
          >
            <Icon name="bookmark" />
            {!!knownSaved.length && (
              <span className="hall-badge">{knownSaved.length}</span>
            )}
          </button>
        </div>
      </header>
      <div
        className="hall-room"
        inert={screen !== "gallery"}
        aria-hidden={screen !== "gallery"}
      >
        <picture className="hall-poster">
          <source
            media="(orientation: portrait) and (max-width: 1100px)"
            srcSet="/images/hall/gallery-portrait.webp"
          />
          <Image
            src="/images/hall/gallery.webp"
            alt=""
            fill
            unoptimized
            fetchPriority="high"
            loading="eager"
            sizes="100vw"
          />
        </picture>
        <div className="hall-canvas" ref={host} aria-hidden="true" />
        <div className="hall-veil" aria-hidden="true" />
        <div className="hall-gui">
          <div className="hall-arrows">
            <button aria-label="回廊を戻る" onClick={() => step(-1)}>
              <Icon name="arrow" />
            </button>
            <button aria-label="回廊を進む" onClick={() => step(1)}>
              <Icon name="arrow" />
            </button>
          </div>
          <div className="hall-hint">
            <p>
              <span>
                {failed
                  ? "Explore the collection in List view"
                  : focus === null
                    ? "Scroll or drag to walk round"
                    : "Click the work to open it"}
              </span>
            </p>
            <p>
              <span>
                {failed
                  ? "Select a project to see its details"
                  : focus === null
                    ? "Click a work to look closer"
                    : "Esc or click away to step back"}
              </span>
            </p>
          </div>
          {toggle("gallery")}
          <div className="hall-caption">
            <p className="hall-kicker">
              <span>YOU ARE WALKING PAST</span>
            </p>
            <div className="hall-title-row">
              <h1 lang="en" ref={title}>
                <span>HAUNTED</span> <span>HALL</span>
              </h1>
              <button className="hall-enter" onClick={() => showList()}>
                <span>
                  ENTER THE COLLECTION <Icon name="arrow" />
                </span>
              </button>
            </div>
          </div>
          {focus !== null && (
            <button
              className="hall-skip hall-open-key"
              onClick={() => openWork(focus)}
            >
              {items[focus].title}の詳細を開く
            </button>
          )}
        </div>
        <span className="hall-open-pill" ref={pill} aria-hidden="true">
          OPEN THE WORK
        </span>
      </div>
      {screen === "list" && (
        <section
          className="hall-list hall-surface"
          aria-labelledby="hall-list-title"
        >
          <div className="hall-list-heading">
            <div>
              <p className="hall-micro">
                THE COLLECTION / {String(items.length).padStart(2, "0")} WORKS
              </p>
              <h2 ref={listTitle} tabIndex={-1} id="hall-list-title">
                HAUNTED HALL — ALL WORKS
              </h2>
            </div>
            {toggle("list")}
          </div>
          <label className="hall-filter">
            <Icon name="search" />
            <input
              ref={search}
              aria-label="作品名・説明で絞り込む"
              type="search"
              placeholder="作品を検索"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <div className="hall-grid">
            {results.map(({ item, index }) => (
              <WorkCard
                key={item.id}
                item={item}
                index={index}
                onOpen={openWork}
              />
            ))}
          </div>
          {!results.length && (
            <p role="status" className="hall-empty">
              「{query}」に当てはまる作品はありません。
            </p>
          )}
        </section>
      )}
      {screen === "detail" && (
        <WorkDetail
          key={detail.index}
          items={items}
          index={detail.index}
          from={detail.from}
          author={author}
          saved={knownSaved.includes(items[detail.index].id)}
          onOpen={openWork}
          onGallery={showGallery}
          onList={() => showList()}
          onSave={() => {
            setSaved(items[detail.index].id, true);
            setDrawer(true);
          }}
        />
      )}
      {drawer && (
        <HallSaved
          items={items}
          saved={knownSaved}
          onRemove={(id) => setSaved(id, false)}
          onOpen={openWork}
          onClose={() => setDrawer(false)}
        />
      )}
    </main>
  );
}
