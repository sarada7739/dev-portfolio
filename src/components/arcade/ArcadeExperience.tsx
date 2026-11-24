"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import ArcadeStage from "./ArcadeStage";

const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeMotion(notify: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

function motionPreference() {
  return window.matchMedia(motionQuery).matches ? "reduce" : "allow";
}

function serverPreference() {
  return "pending";
}

function CategoryStrip() {
  const categories = ["WEB APPS", "INDIE GAMES", "DEV TOOLS", "MOBILE APPS"];
  return (
    <div className="arc-strip" aria-hidden="true">
      <div className="arc-strip-track">
        {[0, 1, 2, 3].map((repeat) => (
          <span className="arc-strip-group" key={repeat}>
            {categories.map((category) => (
              <span key={category}>
                <i className="arc-pixel-star" />
                {category}
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function ArcadeExperience({
  author,
  children,
}: {
  author: string;
  children: ReactNode;
}) {
  const stageArea = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const preference = useSyncExternalStore(
    subscribeMotion,
    motionPreference,
    serverPreference,
  );
  const active = preference === "allow" && !paused;
  const ready = preference !== "pending";

  useEffect(() => {
    const area = stageArea.current;
    if (!area) return;
    let visible = false;
    const sync = () => {
      area.dataset.inView = String(visible && !document.hidden);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(area);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <div
      className="arcade"
      id="arcade-top"
      data-arcade-motion={active ? "on" : "off"}
      data-ready={ready}
    >
      <a href="#games" className="skip-link">
        作品選択へ移動
      </a>
      <header className="arc-header">
        <div className="arc-wrap arc-nav-wrap">
          <a
            href="#arcade-top"
            className="arc-brand"
            aria-label="sarada7739 アーケード版の先頭へ"
          >
            <span className="arc-invader" aria-hidden="true" />
            <span>
              SARADA<span className="arc-brand-number">7739</span>
            </span>
          </a>
          <nav className="arc-nav" aria-label="アーケード版ナビゲーション">
            <a className="arc-nav-extra" href="#games">
              作品選択
            </a>
            <Link className="arc-nav-extra" href="/#contact" prefetch={false}>
              お問い合わせ
            </Link>
            <Link href="/" prefetch={false}>
              通常版
            </Link>
            <button
              className="arc-motion"
              type="button"
              aria-label="アニメーション演出"
              aria-pressed={active}
              disabled={preference !== "allow"}
              title={
                preference === "reduce"
                  ? "端末設定に合わせて演出を停止中"
                  : active
                    ? "演出を停止"
                    : "演出を再開"
              }
              onClick={() => setPaused((previous) => !previous)}
            >
              <span
                className={active ? "arc-pause-symbol" : "arc-play-symbol"}
                aria-hidden="true"
              />
              <span>
                MOTION <b>{active ? "ON" : "OFF"}</b>
              </span>
            </button>
          </nav>
        </div>
      </header>
      <main>
        <div ref={stageArea} className="arc-attract" data-in-view="false">
          <section className="arc-hero" aria-labelledby="arc-title">
            <div className="arc-wrap arc-hero-layout">
              <div className="arc-copy">
                <p className="arc-byline">
                  <span className="arc-byline-rule" aria-hidden="true" />
                  <span lang="en">{author}</span>
                  <span className="arc-slash" aria-hidden="true">
                    /
                  </span>
                  個人開発者
                </p>
                <h1 className="arc-title" id="arc-title" lang="en">
                  <span>DEV</span>{" "}
                  <span>
                    ARCADE<i aria-hidden="true">.</i>
                  </span>
                </h1>
                <p className="arc-intro">
                  ゲーム、アプリ、開発ツール。
                  <br />
                  個人でつくった作品を集めました。
                </p>
                <a className="arc-start" href="#games">
                  <span className="arc-play-symbol" aria-hidden="true" />
                  作品を選ぶ
                </a>
              </div>
              <ArcadeStage active={active} ready={ready} />
            </div>
          </section>
          <CategoryStrip />
        </div>
        {children}
      </main>
      <footer className="arc-footer">
        <div className="arc-wrap">
          <div className="arc-footer-main">
            <h2 lang="en">
              CONTINUE<span>?</span>
            </h2>
            <Link className="arc-start" href="/#contact" prefetch={false}>
              開発の相談をする
            </Link>
          </div>
          <div className="arc-footer-bar">
            <p lang="en">© {author}</p>
            <nav aria-label="関連ページ">
              <Link href="/#how-i-work" prefetch={false}>
                開発について
              </Link>
              <Link href="/" prefetch={false}>
                通常版
              </Link>
              <Link href="/versions" prefetch={false}>
                バージョン一覧
              </Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
