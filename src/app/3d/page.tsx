import type { Metadata } from "next";
import Link from "next/link";
import SpatialCatalogue, {
  exhibits,
} from "@/components/spatial/SpatialCatalogue";
import SpatialGallery from "@/components/spatial/SpatialGallery";
import { site } from "@/data";
import "./spatial.css";

const title = "ORBITAL GALLERY | sarada7739の個人開発ポートフォリオ";
const description = `${site.author}のゲーム、アプリ、開発ツールを、真鍮の観測機に並ぶ立体展示で巡れます。`;
const artwork = "/images/spatial/gallery.webp";
const items = exhibits.map(({ id, title, image }) => ({ id, title, image }));

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/3d" },
  openGraph: {
    title,
    description,
    url: "/3d",
    siteName: site.title,
    locale: "ja_JP",
    type: "website",
    images: [{ url: artwork, alt: "作品を載せたORBITAL GALLERYの観測機" }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [artwork],
  },
};

export default function SpatialPage() {
  return (
    <div className="spatial" id="spatial-top">
      <a className="skip-link" href="#catalog">
        作品一覧へ移動
      </a>
      <header className="spatial-header">
        <div className="spatial-wrap spatial-header-inner">
          <a
            className="spatial-brand"
            href="#spatial-top"
            aria-label="sarada7739 立体展示版の先頭へ"
          >
            <span className="spatial-emblem" aria-hidden="true" />
            sarada7739
          </a>
          <nav className="spatial-nav" aria-label="立体展示版のナビゲーション">
            <a href="#catalog">作品一覧</a>
            <Link href="/" prefetch={false}>
              通常版へ <span aria-hidden="true">↗</span>
            </Link>
          </nav>
        </div>
      </header>
      <main>
        <SpatialGallery items={items} author={site.author} />
        <SpatialCatalogue />
      </main>
      <footer className="spatial-footer">
        <div className="spatial-wrap spatial-footer-inner">
          <p lang="en">© {site.author}</p>
          <nav aria-label="関連ページ">
            <Link href="/#contact" prefetch={false}>
              お問い合わせ
            </Link>
            <Link href="/versions" prefetch={false}>
              バージョン一覧
            </Link>
            <a href="#spatial-top">
              先頭へ <span aria-hidden="true">↑</span>
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
