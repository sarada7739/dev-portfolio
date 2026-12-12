"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { Icon } from "@astryxdesign/core/Icon";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import { site } from "@/data";
import { exhibitions } from "@/data/exhibitions";

export default function Header({ home = true }: { home?: boolean }) {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const root = home ? "" : "/";
  const sections = site.nav.map(({ label, href }) => (
    <a key={href} href={root + href}>
      {label}
    </a>
  ));

  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    function dismiss(event: PointerEvent) {
      if (menu?.open && !menu.contains(event.target as Node)) menu.open = false;
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, []);

  return (
    <header className="site-header" id="top">
      <Container className="header-inner">
        <a
          href={home ? "#top" : "/"}
          className="brand"
          aria-label="sarada7739 のトップへ"
        >
          <svg viewBox="0 0 36 36" aria-hidden="true" className="brand-mark">
            <g fill="none" strokeWidth="3.2" transform="rotate(-38 18 18)">
              <ellipse cx="18" cy="15" rx="15" ry="8.3" stroke="currentColor" />
              <ellipse
                cx="18"
                cy="21"
                rx="15"
                ry="8.3"
                stroke="var(--color-mint)"
              />
              <path d="M3 15a15 8.3 0 0 0 15 8.3" stroke="currentColor" />
            </g>
          </svg>
          sarada7739
        </a>
        <nav aria-label="サイト内ナビゲーション" className="site-nav">
          <div className="desktop-links">{sections}</div>
          <details
            className="site-menu"
            ref={menuRef}
            onBlur={(event) => {
              if (
                event.relatedTarget &&
                !event.currentTarget.contains(event.relatedTarget)
              )
                event.currentTarget.open = false;
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape" && event.currentTarget.open) {
                event.currentTarget.open = false;
                event.currentTarget.querySelector("summary")?.focus();
              }
            }}
          >
            <summary>
              <span className="menu-desktop">
                展示を切り替え
                <Icon icon="chevronDown" color="inherit" size="sm" />
              </span>
              <span className="menu-mobile">
                <span className="sr-only">メニュー</span>
                <span className="menu-glyph" aria-hidden="true" />
              </span>
            </summary>
            <div
              className="menu-panel"
              onClick={(event) => {
                if ((event.target as Element).closest("a") && menuRef.current)
                  menuRef.current.open = false;
              }}
            >
              <div className="mobile-links">{sections}</div>
              {exhibitions.map(({ href, title, cover }) => (
                <a href={href} key={href} className="exhibition-link">
                  <Image src={cover} width={72} height={44} alt="" />
                  {title}
                  <Icon icon="chevronRight" color="inherit" size="sm" />
                </a>
              ))}
              <a
                href="/versions"
                className="versions-link"
                aria-current={home ? undefined : "page"}
              >
                バージョン一覧
                <Icon icon="chevronRight" color="inherit" size="sm" />
              </a>
            </div>
          </details>
        </nav>
        <Button href={root + "#contact"} tone="secondary" arrow="up-right">
          お問い合わせ
        </Button>
      </Container>
    </header>
  );
}
