"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import { HallArt, Icon, serial, type HallItem } from "./HallArt";

export type OpenWork = (index: number, from?: DOMRect) => void;

export function WorkCard({
  item,
  index,
  onOpen,
}: {
  item: HallItem;
  index: number;
  onOpen: OpenWork;
}) {
  return (
    <button
      className="hall-card"
      onClick={(event) =>
        onOpen(
          index,
          event.currentTarget
            .querySelector(".hall-art")
            ?.getBoundingClientRect(),
        )
      }
    >
      <HallArt
        item={item}
        index={index}
        sizes="(max-width: 819px) 44vw, 17vw"
      />
      <span className="hall-card-title">{item.title}</span>
      <span className="hall-card-meta">{item.meta}</span>
    </button>
  );
}

type DetailProps = {
  items: HallItem[];
  index: number;
  from?: DOMRect;
  author: string;
  saved: boolean;
  onOpen: OpenWork;
  onSave: () => void;
  onGallery: () => void;
  onList: () => void;
};

export function WorkDetail({
  items,
  index,
  from,
  author,
  saved,
  onOpen,
  onSave,
  onGallery,
  onList,
}: DetailProps) {
  const item = items[index];
  const [original, setOriginal] = useState(false);
  const destination = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const target = destination.current;
    if (!target) return;
    section.current?.scrollTo({ top: 0, behavior: "instant" });
    heading.current?.focus({ preventScroll: true });
    if (!from || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = target.getBoundingClientRect();
    if (!from.width || !rect.width) return;
    const animation = target.animate(
      [
        {
          transform: `translate(${from.left - rect.left}px, ${from.top - rect.top}px) scale(${from.width / rect.width}, ${from.height / rect.height})`,
        },
        { transform: "none" },
      ],
      { duration: 300, easing: "cubic-bezier(.25,.75,.25,1)" },
    );
    return () => animation.cancel();
  }, [from]);

  const related = Array.from(
    { length: Math.min(4, items.length - 1) },
    (_, n) => (index + n + 1) % items.length,
  );
  return (
    <section
      className="hall-detail hall-surface"
      ref={section}
      aria-labelledby="hall-detail-title"
    >
      <div className="hall-detail-grid">
        <div className="hall-detail-left">
          <div className="hall-detail-frame" ref={destination}>
            {original && item.fullImage ? (
              <span className="hall-original">
                <Image
                  src={item.fullImage}
                  alt={`${item.title}の作品画像`}
                  fill
                  sizes="(max-width: 819px) 94vw, 40vw"
                />
              </span>
            ) : (
              <HallArt
                item={item}
                index={index}
                sizes="(max-width: 819px) 94vw, 40vw"
              />
            )}
          </div>
          <div className="hall-meta hall-detail-delayed">
            <span>
              {serial(index)} / {String(items.length).padStart(2, "0")}
            </span>
            <button onClick={onGallery}>
              <Icon name="lantern" /> 回廊で見る
            </button>
            <button onClick={onList}>作品一覧</button>
          </div>
        </div>
        <div className="hall-detail-copy hall-detail-delayed">
          <p className="hall-micro">PROJECT N° {serial(index)}</p>
          <h2 id="hall-detail-title" ref={heading} tabIndex={-1}>
            {item.title}
          </h2>
          <p className="hall-author">{author}</p>
          <p className="hall-description">{item.description}</p>
          <p className="hall-date">{item.meta}</p>
          {item.fullImage && (
            <fieldset className="hall-choices">
              <legend>作品画像</legend>
              <button
                aria-pressed={!original}
                onClick={() => setOriginal(false)}
              >
                展示ポスター
              </button>
              <button aria-pressed={original} onClick={() => setOriginal(true)}>
                {item.feature ? "アプリ画面" : "オリジナル画像"}
              </button>
            </fieldset>
          )}
          <div className="hall-detail-actions">
            <button className="hall-primary" onClick={onSave}>
              <Icon name="bookmark" />
              {saved ? "保存リストを見る" : "作品を保存する"}
            </button>
            {item.href && item.href !== "#" && (
              <a href={item.href} target="_blank" rel="noopener noreferrer">
                作品サイト ↗
              </a>
            )}
            {item.github && (
              <a href={item.github} target="_blank" rel="noopener noreferrer">
                GitHub ↗
              </a>
            )}
          </div>
          <details className="hall-accordion">
            <summary>
              作品情報 <span aria-hidden="true">+</span>
            </summary>
            <div>
              <p>
                {item.feature ? item.feature.heading : item.title} · {item.meta}
              </p>
              {item.feature && <p>{item.feature.tags.join(" / ")}</p>}
              {item.fullImage && (
                <a
                  href={item.fullImage}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  作品画像を大きく見る ↗
                </a>
              )}
            </div>
          </details>
        </div>
      </div>
      {!!related.length && (
        <div className="hall-related hall-detail-delayed">
          <h3>MORE FROM THE HALL</h3>
          <div>
            {related.map((n) => (
              <WorkCard
                key={items[n].id}
                item={items[n]}
                index={n}
                onOpen={onOpen}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
