"use client";

import { useRef } from "react";
import Container from "@/components/ui/Container";
import { site } from "@/data";

const destinations: Record<string, string> = {
  制作物: "#works",
  一覧: "#works-all",
  開発について: "#how-i-work",
  お問い合わせ: "#contact",
  "3D展示版": "/3d",
  アーケード版: "/arcade",
  バージョン一覧: "/versions",
};

export default function Header({ home = true }: { home?: boolean }) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  function renderLink(item: string) {
    const destination = destinations[item] ?? "#works";
    const href =
      !home && destination.startsWith("#") ? "/" + destination : destination;
    return (
      <li key={item}>
        <a
          href={href}
          className={destination === "#contact" ? "nav-contact" : undefined}
          aria-current={
            !home && destination === "/versions" ? "page" : undefined
          }
          onClick={() => {
            if (menuRef.current) menuRef.current.open = false;
          }}
        >
          {item}
        </a>
      </li>
    );
  }
  return (
    <header className="site-header" id="top">
      <Container className="header-inner">
        <a
          href={home ? "#top" : "/"}
          className="brand"
          aria-label="sarada7739 のトップへ"
        >
          <span className="brand-mark" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          sarada7739
        </a>
        <nav aria-label="サイト内ナビゲーション" className="desktop-nav">
          <ul className="nav-links">{site.nav.map(renderLink)}</ul>
        </nav>
        <div className="flex items-center gap-1 min-[24rem]:gap-3 min-[47.5rem]:hidden">
          <a
            href="/3d"
            className="inline-flex min-h-11 items-center justify-center text-sm text-ink-soft"
          >
            3D<span className="max-[26rem]:sr-only">展示</span>版
          </a>
          <a
            href="/arcade"
            className="inline-flex min-h-11 items-center text-sm text-ink-soft"
          >
            アーケード<span className="max-[24rem]:sr-only">版</span>
          </a>
          <details
            className="mobile-menu"
            ref={menuRef}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget))
                event.currentTarget.open = false;
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary")?.focus();
              }
            }}
          >
            <summary className="min-w-11 justify-center">
              <span className="max-[26rem]:sr-only">メニュー</span>
              <span className="menu-glyph" aria-hidden="true" />
            </summary>
            <nav aria-label="モバイルナビゲーション">
              <ul className="nav-links">
                {site.nav
                  .filter(
                    (item) => item !== "アーケード版" && item !== "3D展示版",
                  )
                  .map(renderLink)}
              </ul>
            </nav>
          </details>
        </div>
      </Container>
    </header>
  );
}
