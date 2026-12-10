import type { Metadata } from "next";
import HallExperience from "@/components/hall/HallExperience";
import { exhibits } from "@/components/spatial/SpatialCatalogue";
import { site } from "@/data";
import "./fonts.css";
import "./hall.css";

const title = "Haunted Hall | Masato Gotoの個人開発作品回廊";
const description =
  "暖かな灯りの回廊を歩きながら、Nisoineをはじめとする個人開発のゲームやアプリを巡れます。";
const cover = "/images/hall/gallery.webp";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/hall" },
  openGraph: { title, description, url: "/hall", images: [cover] },
  twitter: { card: "summary_large_image", title, description, images: [cover] },
};

export default function HallPage() {
  return (
    <>
      <HallExperience items={exhibits} author={site.author} />
      <noscript>
        <style>{".hall {display:none}"}</style>
        <main className="hall-static">
          <a href="/versions">← バージョン一覧</a>
          <h1>Haunted Hall</h1>
          <p>{site.author} の個人開発作品</p>
          {exhibits.map((item) => (
            <article key={item.id}>
              <h2>{item.title}</h2>
              <p>{item.description}</p>
              {item.fullImage && <a href={item.fullImage}>作品画像を見る</a>}
              {item.href && item.href !== "#" && (
                <a href={item.href} rel="noopener noreferrer">
                  作品を開く
                </a>
              )}
              {item.github && (
                <a href={item.github} rel="noopener noreferrer">
                  GitHub
                </a>
              )}
            </article>
          ))}
        </main>
      </noscript>
    </>
  );
}
