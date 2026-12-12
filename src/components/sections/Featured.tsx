import Image from "next/image";
import Container from "@/components/ui/Container";
import Tag from "@/components/ui/Tag";
import Button from "@/components/ui/Button";
import { featured, works } from "@/data";

export default function Featured() {
  return (
    <section
      id="works"
      className="featured-section section"
      aria-labelledby="works-heading"
    >
      <Container>
        <div className="feature-heading">
          <h2 className="section-kicker" id="works-heading" lang="en">
            Featured Project
          </h2>
          {works.length > 0 && (
            <a className="text-link" href="#works-all">
              作品一覧へ
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M4 4l12 12M5 16h11V5" />
              </svg>
            </a>
          )}
        </div>
        <div className="featured-project">
          <div className="featured-art">
            <Image
              src={featured.photo}
              alt="海辺で夕日を眺めるふたり"
              fill
              sizes="(min-width: 1440px) 820px, (min-width: 760px) 57vw, 100vw"
              className="featured-photo"
            />
            <Image
              src={featured.phoneFrame}
              alt="Nisoine のホーム画面"
              width={359}
              height={714}
              sizes="(min-width: 760px) 240px, 30vw"
              className="featured-phone"
            />
          </div>
          <div className="featured-copy">
            <h3 lang="en">Nisoine</h3>
            <p className="featured-summary">
              <span>ふたりの日常を</span>
              <span>記録するアプリ。</span>
            </p>
            <p className="muted-text">{featured.description}</p>
            <div className="tag-list">
              {featured.tags.map((tag) => (
                <Tag key={tag} label={tag} />
              ))}
            </div>
            <Button
              href={featured.ctaHref}
              external
              tone="secondary"
              arrow="up-right"
            >
              {`Nisoineを${featured.ctaLabel}`}
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
