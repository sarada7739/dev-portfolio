import type { Metadata } from "next";
import { exhibitions } from "@/data/exhibitions";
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

const archives = [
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

function EditionLink({
  edition,
}: {
  edition: (typeof exhibitions)[number] & { date?: string };
}) {
  const { href, title, cover, date } = edition;
  return (
    <a className="edition-link" href={href}>
      <span
        className={
          href === "/arcade"
            ? "edition-cover edition-cover-arcade"
            : "edition-cover"
        }
      >
        <Image
          src={cover}
          alt=""
          fill
          sizes={
            date
              ? "144px"
              : "(min-width: 1440px) 406px, (min-width: 760px) 29vw, 90vw"
          }
        />
      </span>
      <h3>
        {title} <span aria-hidden="true">↗</span>
      </h3>
      {date && (
        <time className="edition-note" dateTime={date}>
          {date.replaceAll("-", ".")} 時点
        </time>
      )}
    </a>
  );
}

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
          <h2 className="versions-subtitle">現在の制作物を展示</h2>
          <div className="edition-list">
            {exhibitions.map((edition) => (
              <EditionLink key={edition.href} edition={edition} />
            ))}
          </div>
          <h2 className="versions-subtitle">過去のバージョン</h2>
          <div className="edition-list edition-archives">
            {archives.map((edition) => (
              <EditionLink key={edition.href} edition={edition} />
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
