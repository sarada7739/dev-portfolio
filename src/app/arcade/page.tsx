import type { Metadata } from "next";
import ArcadeExperience from "@/components/arcade/ArcadeExperience";
import ArcadeLibrary from "@/components/arcade/ArcadeLibrary";
import { site } from "@/data";
import "./arcade.css";

const title = "DEV ARCADE | sarada7739の個人開発ポートフォリオ";
const description =
  "Masato Gotoのゲーム、アプリ、開発ツールを遊ぶように巡るアーケード版ポートフォリオ。";
const artwork = "/images/arcade/cabinet.webp";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/arcade" },
  openGraph: {
    title,
    description,
    url: "/arcade",
    siteName: site.title,
    locale: "ja_JP",
    type: "website",
    images: [
      {
        url: artwork,
        width: 1080,
        height: 1080,
        alt: "DEV ARCADEのゲーム筐体",
      },
    ],
  },
  twitter: { card: "summary", title, description, images: [artwork] },
};

export default function ArcadePage() {
  return (
    <ArcadeExperience author={site.author}>
      <ArcadeLibrary />
    </ArcadeExperience>
  );
}
