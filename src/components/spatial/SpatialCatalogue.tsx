import Image from "next/image";
import { featured, works, type Work } from "@/data";

export type Exhibit = {
  id: string;
  title: string;
  image: string;
  fullImage: string;
  meta: string;
  description: string;
  feature?: typeof featured;
  href?: string;
  github?: string;
};

export const exhibits: Exhibit[] = [
  {
    id: "exhibit-nisoine",
    title: featured.label,
    image: featured.photo,
    fullImage: featured.screen,
    meta: "代表作",
    description: featured.description,
    feature: featured,
    href: featured.ctaHref,
  },
  ...works.map((work: Work) => ({
    id: `exhibit-work-${work.slug}`,
    title: [work.title, work.titleMasked].filter(Boolean).join(" "),
    image: work.thumbnail || work.image || "",
    fullImage: work.image || work.thumbnail,
    meta: work.year.replace(/^Y(?=\d{4}$)/, ""),
    description: work.description,
    href: work.href,
    github: work.github,
  })),
];

function ExhibitLink({ href, label }: { href?: string; label: string }) {
  if (!href || href === "#") return null;
  const external = /^https?:\/\//.test(href);
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
    >
      {label}
      <span aria-hidden="true">↗</span>
    </a>
  );
}

export default function SpatialCatalogue() {
  return (
    <section
      className="spatial-catalog"
      id="catalog"
      aria-labelledby="catalog-title"
    >
      <div className="spatial-wrap">
        <header className="spatial-catalog-heading">
          <h2 id="catalog-title">作品一覧</h2>
          <p>
            全 <b>{exhibits.length}</b> 作品
          </p>
        </header>
        <div className="spatial-grid">
          {exhibits.map((exhibit, index) => (
            <article
              key={exhibit.id}
              id={exhibit.id}
              aria-labelledby={`${exhibit.id}-title`}
              tabIndex={-1}
              className={
                exhibit.feature
                  ? "spatial-record spatial-feature"
                  : "spatial-record"
              }
            >
              {exhibit.image && (
                <a
                  className="spatial-record-art"
                  href={exhibit.fullImage}
                  aria-label={`${exhibit.title}の${exhibit.feature ? "アプリ画面" : "作品画像"}を開く`}
                >
                  <Image
                    src={exhibit.image}
                    alt={
                      exhibit.feature
                        ? "海辺で夕日を眺めるふたり"
                        : `${exhibit.title}の作品画像`
                    }
                    fill
                    sizes={
                      exhibit.feature
                        ? "(min-width: 100rem) 670px, (min-width: 47.5rem) 46vw, 94vw"
                        : "(min-width: 100rem) 460px, (min-width: 64rem) 29vw, (min-width: 40rem) 45vw, 94vw"
                    }
                  />
                  {exhibit.feature && (
                    <Image
                      src={exhibit.feature.phoneFrame}
                      alt={`${exhibit.title}のホーム画面`}
                      width={359}
                      height={714}
                      sizes="(min-width: 64rem) 145px, (min-width: 47.5rem) 13vw, 23vw"
                      className="spatial-feature-phone"
                    />
                  )}
                </a>
              )}
              <div className="spatial-record-info">
                <p className="spatial-record-meta">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  {exhibit.meta}
                </p>
                <h3 id={`${exhibit.id}-title`}>{exhibit.title}</h3>
                {exhibit.feature && (
                  <p className="spatial-feature-heading">
                    {exhibit.feature.heading}
                  </p>
                )}
                <p className="spatial-record-description">
                  {exhibit.description}
                </p>
                <div className="spatial-record-links">
                  <ExhibitLink
                    href={exhibit.href}
                    label={
                      exhibit.feature
                        ? `${exhibit.title}を${exhibit.feature.ctaLabel}`
                        : "作品を開く"
                    }
                  />
                  <ExhibitLink href={exhibit.github} label="GitHub" />
                  <ExhibitLink
                    href={exhibit.fullImage}
                    label={exhibit.feature ? "アプリ画面" : "作品画像"}
                  />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
