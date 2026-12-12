"use client";

import { Button } from "@astryxdesign/core/Button";
import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import { HallArt, Icon, serial, type HallItem } from "./HallArt";

export type OpenWork = (index: number, from?: DOMRect) => void;

export function WorkCard({
  item,
  index,
  saved,
  onOpen,
}: {
  item: HallItem;
  index: number;
  saved?: boolean;
  onOpen: OpenWork;
}) {
  return (
    <button
      className="hall-card"
      data-work={index}
      onClick={(event) =>
        onOpen(
          index,
          event.currentTarget
            .querySelector(".hall-card-image")
            ?.getBoundingClientRect(),
        )
      }
    >
      <span className="hall-card-image">
        {item.image && (
          <Image
            src={item.image}
            fill
            alt=""
            sizes="(max-width: 640px) 44vw, 24vw"
          />
        )}
        {saved && (
          <span className="hall-saved-flag" aria-label="保存済み">
            <Icon name="bookmark" />
          </span>
        )}
      </span>
      <span className="hall-card-meta">
        N° {serial(index)} <span>{item.meta}</span>
      </span>
      <span className="hall-card-title">{item.title}</span>
    </button>
  );
}

type DetailProps = {
  items: HallItem[];
  index: number;
  from?: DOMRect;
  author: string;
  savedIds: string[];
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
  savedIds,
  onOpen,
  onSave,
  onGallery,
  onList,
}: DetailProps) {
  const item = items[index];
  const saved = savedIds.includes(item.id);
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
          {item.fullImage && (
            <fieldset className="hall-choices">
              <legend className="sr-only">作品画像</legend>
              <button
                aria-pressed={!original}
                onClick={() => setOriginal(false)}
              >
                展示ポスター
              </button>
              <button aria-pressed={original} onClick={() => setOriginal(true)}>
                {item.feature ? "アプリ画面" : "オリジナル画像"}
              </button>
              <a
                href={item.fullImage}
                aria-label="作品画像を大きく見る（新しいタブ）"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="expand" />
              </a>
            </fieldset>
          )}
        </div>
        <div className="hall-detail-copy hall-detail-delayed">
          <div className="hall-meta">
            <button onClick={onList}>
              <Icon name="list" /> 作品一覧
            </button>
            <button onClick={onGallery}>
              <Icon name="lantern" /> 回廊で見る
            </button>
          </div>
          <p className="hall-micro">
            <Icon name="spark" /> Project N° {serial(index)} /{" "}
            {String(items.length).padStart(2, "0")}
          </p>
          <h2 id="hall-detail-title" ref={heading} tabIndex={-1}>
            {item.title}
          </h2>
          <p className="hall-author">
            {author}
            <span className="hall-date">{item.meta}</span>
          </p>
          <p className="hall-description">{item.description}</p>
          <div className="hall-detail-actions">
            <Button
              className="hall-primary"
              variant="primary"
              onClick={onSave}
              icon={<Icon name="bookmark" />}
              label={saved ? "保存リストを見る" : "作品を保存する"}
            />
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
          <h3 lang="en">More from the Hall</h3>
          <div>
            {related.map((n) => (
              <WorkCard
                key={items[n].id}
                item={items[n]}
                index={n}
                saved={savedIds.includes(items[n].id)}
                onOpen={onOpen}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
