import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Header from "@/components/sections/Header";
import Container from "@/components/ui/Container";

export const metadata: Metadata = {
  title: "バージョン一覧 | sarada7739",
  description:
    "個人開発ポートフォリオの回廊版、3D展示版、アーケード版、過去のネオン版・クラシック版を閲覧できます。",
  alternates: { canonical: "/versions" },
};

const editions = [
  {
    href: "/hall",
    title: "回廊版 · Haunted Hall",
    cover: "/images/hall/gallery.webp",
  },
  {
    href: "/3d",
    title: "3D展示版",
    cover: "/images/spatial/gallery.webp",
  },
  {
    href: "/arcade",
    title: "アーケード版",
    cover: "/images/arcade/cabinet.webp",
  },
  {
    href: "/editions/neon",
    title: "ネオン版",
    date: "2026-11-13",
    cover: "/editions/media/neon-cover.webp",
  },
  {
    href: "/editions/classic",
    title: "クラシック版",
    date: "2026-11-12",
    cover: "/editions/media/classic-cover.webp",
  },
];

export default function Versions() {
  return (
    <>
      <a href="#versions" className="skip-link">
        バージョン一覧へ移動
      </a>
      <Header home={false} />
      <main id="versions" className="versions-main">
        <Container>
          <h1 className="section-title">バージョン一覧</h1>
          <div className="edition-list">
            {editions.map((edition) => (
              <a
                className="edition-link"
                key={edition.href}
                href={edition.href}
              >
                <span
                  className={
                    edition.href === "/arcade"
                      ? "edition-cover edition-cover-arcade"
                      : "edition-cover"
                  }
                >
                  <Image
                    src={edition.cover}
                    alt=""
                    fill
                    sizes="(min-width: 1440px) 300px, (min-width: 1024px) 21vw, (min-width: 640px) 43vw, 90vw"
                  />
                </span>
                {edition.date ? (
                  <time className="edition-note" dateTime={edition.date}>
                    {edition.date.replaceAll("-", ".")} 時点
                  </time>
                ) : (
                  <span className="edition-note">現在の制作物を掲載</span>
                )}
                <h2>
                  {edition.title} <span aria-hidden="true">↗</span>
                </h2>
              </a>
            ))}
          </div>
          <Link href="/" className="text-link">
            ← 通常版へ戻る
          </Link>
        </Container>
      </main>
    </>
  );
}
