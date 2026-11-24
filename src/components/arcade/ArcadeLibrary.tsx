import Image from "next/image";
import type { ReactNode } from "react";
import { featured, works, type Work } from "@/data";
import styles from "./ArcadeLibrary.module.css";

const coverSizes =
  "(min-width: 89rem) 410px, (min-width: 64rem) 30vw, (min-width: 40rem) 45vw, 92vw";

type CartridgeProps = {
  title: string;
  mask?: string;
  meta: string;
  cover?: string;
  phone?: string;
  children: ReactNode;
};

function Cartridge({
  title,
  mask,
  meta,
  cover,
  phone,
  children,
}: CartridgeProps) {
  const fullTitle = mask ? `${title} ${mask}` : title;
  return (
    <li>
      <details className={styles.cartridge} name="arcade-cartridges">
        <summary className={styles.select} aria-label={`${fullTitle}の詳細`}>
          <span className={styles.art}>
            {cover && (
              <Image
                src={cover}
                alt={
                  phone ? "海辺で夕日を眺めるふたり" : `${fullTitle}の作品画像`
                }
                fill
                sizes={coverSizes}
                className={styles.cover}
              />
            )}
            {phone && (
              <Image
                src={phone}
                alt={`${title}のホーム画面`}
                width={359}
                height={714}
                sizes="(min-width: 64rem) 96px, 22vw"
                className={styles.phone}
              />
            )}
          </span>
          <span className={styles.caption}>
            <span className={styles.names}>
              {meta && <span className={styles.meta}>{meta}</span>}
              <span className={styles.name}>
                {title}
                {mask && (
                  <>
                    {" "}
                    <span className={styles.mask}>{mask}</span>
                  </>
                )}
              </span>
            </span>
            <span aria-hidden="true" className={styles.switch} />
          </span>
        </summary>
        <div className={styles.info}>{children}</div>
      </details>
    </li>
  );
}

function Destination({
  href,
  children,
}: {
  href?: string;
  children: ReactNode;
}) {
  if (!href || href === "#") return null;
  return (
    <a
      href={href}
      target={/^https?:\/\//.test(href) ? "_blank" : undefined}
      rel="noopener noreferrer"
    >
      {children}
    </a>
  );
}

export default function ArcadeLibrary() {
  return (
    <section
      id="games"
      aria-labelledby="arcade-games-heading"
      className={styles.library}
    >
      <div className={styles.inner}>
        <header className={styles.heading}>
          <h2 id="arcade-games-heading" lang="en">
            GAME SELECT
          </h2>
          <p className={styles.count}>
            全 <strong>{works.length + 1}</strong> 作品
          </p>
        </header>
        <ul className={styles.grid}>
          <Cartridge
            title={featured.label}
            meta="代表作"
            cover={featured.photo}
            phone={featured.phoneFrame}
          >
            <p className={styles.featuredHeading}>{featured.heading}</p>
            <p>{featured.description}</p>
            <ul className={styles.tags} aria-label="使用技術">
              {featured.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
            <div className={styles.links}>
              <Destination href={featured.ctaHref}>
                {featured.label}を{featured.ctaLabel}
              </Destination>
              <Destination href={featured.screen}>アプリ画面を拡大</Destination>
            </div>
          </Cartridge>
          {works.map((work: Work) => (
            <Cartridge
              key={work.slug}
              title={work.title}
              mask={work.titleMasked}
              meta={work.year.replace(/^Y(?=\d{4}$)/, "")}
              cover={work.thumbnail || work.image}
            >
              <p>{work.description}</p>
              <div className={styles.links}>
                <Destination href={work.href}>作品を開く</Destination>
                <Destination href={work.github}>GitHubを見る</Destination>
                <Destination href={work.image || work.thumbnail}>
                  作品画像を拡大
                </Destination>
              </div>
            </Cartridge>
          ))}
        </ul>
      </div>
    </section>
  );
}
