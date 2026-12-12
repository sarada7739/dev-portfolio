"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import Image from "next/image";
import Link from "next/link";
import { Icon, serial, type HallItem } from "./HallArt";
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
  const triggerFocus = useRef(false);
  const desiredFocus = useRef<number | null>(null);
  const list = useRef<HTMLElement>(null);
  const restore = useRef<{ top: number; index: number } | null>(null);
  const count = String(items.length).padStart(2, "0");
  const openWork = useCallback((index: number, from?: DOMRect) => {
    if (list.current) restore.current = { top: list.current.scrollTop, index };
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
    let tipInset = 0;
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
            const label = serial(pos.index) + "  /  " + items[pos.index].title;
            if (pill.current.textContent !== label) {
              pill.current.textContent = label;
              tipInset = pill.current.offsetWidth / 2 + 10;
            }
            pill.current.style.left =
              Math.max(
                tipInset,
                Math.min(pos.x, window.innerWidth - tipInset),
              ) + "px";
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

  useLayoutEffect(() => {
    if (screen !== "list") return;
    if (triggerFocus.current) search.current?.focus();
    else if (restore.current && list.current) {
      const { top, index } = restore.current;
      list.current.scrollTop = top;
      const card = list.current.querySelector<HTMLButtonElement>(
        `[data-work="${index}"]`,
      );
      (card ?? listTitle.current)?.focus({ preventScroll: true });
    } else listTitle.current?.focus({ preventScroll: true });
    restore.current = null;
    triggerFocus.current = false;
  }, [screen]);

  function showList(focusSearch = false) {
    setDrawer(false);
    if (screen === "list") {
      if (focusSearch) search.current?.focus();
      else list.current?.scrollTo({ top: 0 });
      return;
    }
    triggerFocus.current = focusSearch;
    if (!restore.current) setQuery("");
    setScreen("list");
  }
  function showGallery() {
    if (screen === "detail" && !failed) desiredFocus.current = detail.index;
    if (screen === "gallery") scene.current?.back();
    restore.current = null;
    setScreen("gallery");
    setDrawer(false);
    brand.current?.focus({ preventScroll: true });
  }
  const selected = failed ? null : focus;
  function step(direction: number) {
    if (failed) showList();
    else if (selected !== null)
      scene.current?.focus(
        (selected + direction + items.length) % items.length,
      );
    else scene.current?.step(direction);
  }
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (drawer || event.defaultPrevented || event.isComposing) return;
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      showList(true);
      return;
    }
    if (event.key === "Escape") {
      if (screen === "detail" && restore.current) showList();
      else if (screen !== "gallery") showGallery();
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
        <Icon name="gallery" /> Gallery
      </button>
      <button aria-pressed={active === "list"} onClick={() => showList()}>
        <Icon name="list" /> {failed ? "作品一覧" : "List"}
      </button>
    </div>
  );
  return (
    <main
      className="hall"
      data-screen={screen}
      data-ready={ready}
      data-focused={selected !== null}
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
          <button
            aria-current={screen === "gallery" ? "page" : undefined}
            onClick={showGallery}
          >
            Gallery
          </button>
          <button
            aria-current={screen !== "gallery" ? "page" : undefined}
            onClick={() => showList()}
          >
            Works
          </button>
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
            aria-keyshortcuts="Control+K Meta+K"
            title="作品を検索（Ctrl+K / ⌘K）"
          >
            <Icon name="search" />
            <span>作品を検索</span>
          </button>
          <IconButton
            className="hall-tool"
            href="/versions"
            label="バージョン一覧"
            icon={<Icon name="versions" />}
            variant="ghost"
          />
          <div className="hall-bookmarks">
            <IconButton
              className="hall-tool"
              icon={<Icon name="bookmark" />}
              variant="ghost"
              onClick={() => setDrawer(true)}
              label={`保存リストを開く（${knownSaved.length}件）`}
            />
            {!!knownSaved.length && (
              <span aria-hidden="true" className="hall-badge">
                {knownSaved.length}
              </span>
            )}
          </div>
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
          <div className="hall-caption">
            {selected === null ? (
              <>
                <p className="hall-kicker" lang="en">
                  <Icon name="spark" /> Project Collection <span>/</span>{" "}
                  {count} Works
                </p>
                <h1 lang="en">
                  <span>Haunted</span> <span>Hall</span>
                </h1>
              </>
            ) : (
              <div className="hall-focus" aria-live="polite">
                <p className="hall-kicker">
                  <Icon name="spark" /> N° {serial(selected)} <span>/</span>{" "}
                  {count}
                </p>
                <h1>{items[selected].title}</h1>
                <div className="hall-focus-actions">
                  <Button
                    className="hall-focus-open"
                    label="詳細を見る"
                    endContent={<Icon name="arrow" />}
                    variant="primary"
                    onClick={() => openWork(selected)}
                  />
                  <button className="hall-retreat" onClick={showGallery}>
                    回廊に戻る
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="hall-controls">
            {selected === null && (
              <p className="hall-hint">
                {failed ? (
                  "作品一覧から展示をご覧ください"
                ) : (
                  <>
                    <Icon name="mouse" />
                    <span className="hall-desktop-hint">スクロールで移動</span>
                    <span className="hall-touch-hint">スワイプで移動</span>
                    <span className="hall-divider" aria-hidden="true" />
                    <span>額を選んで作品に近づく</span>
                  </>
                )}
              </p>
            )}
            {!failed && (
              <div className="hall-arrows">
                <IconButton
                  label={selected === null ? "回廊を戻る" : "前の作品"}
                  icon={<Icon name="arrow" />}
                  variant="ghost"
                  onClick={() => step(-1)}
                />
                <IconButton
                  label={selected === null ? "回廊を進む" : "次の作品"}
                  icon={<Icon name="arrow" />}
                  variant="ghost"
                  onClick={() => step(1)}
                />
              </div>
            )}
            {toggle("gallery")}
          </div>
        </div>
        <span className="hall-open-pill" ref={pill} aria-hidden="true" />
      </div>
      {screen === "list" && (
        <section
          ref={list}
          className="hall-list hall-surface"
          aria-labelledby="hall-list-title"
        >
          <div className="hall-list-heading">
            <div>
              <p className="hall-micro">
                <Icon name="spark" /> Haunted Hall
              </p>
              <h2 ref={listTitle} tabIndex={-1} id="hall-list-title">
                Collection
              </h2>
            </div>
            {toggle("list")}
          </div>
          <div className="hall-list-tools">
            <label className="hall-filter">
              <Icon name="search" />
              <input
                ref={search}
                aria-label="作品名・説明で絞り込む"
                type="search"
                placeholder="作品名・説明で検索"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <span role="status">
              {query ? results.length + " / " : ""}
              {items.length} 作品
            </span>
          </div>
          <div className="hall-grid">
            {results.map(({ item, index }) => (
              <WorkCard
                key={item.id}
                item={item}
                index={index}
                saved={knownSaved.includes(item.id)}
                onOpen={openWork}
              />
            ))}
          </div>
          {!results.length && (
            <div className="hall-empty">
              <p>該当する作品はありません。</p>
              <button
                onClick={() => {
                  setQuery("");
                  search.current?.focus();
                }}
              >
                すべての作品を表示
              </button>
            </div>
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
          savedIds={knownSaved}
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
          onList={() => {
            setQuery("");
            restore.current = null;
            showList();
          }}
          onClose={() => setDrawer(false)}
        />
      )}
    </main>
  );
}
