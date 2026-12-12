import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import ParticleArtwork from "@/components/particles/ParticleArtwork";
import { site } from "@/data";

export default function Hero() {
  return (
    <section className="hero" aria-labelledby="portfolio-title">
      <Container className="hero-grid">
        <div className="hero-copy">
          <p className="signature" lang="en">
            {site.author}
          </p>
          <h1 className="hero-title" id="portfolio-title" lang="en">
            Developer
            <br />
            <span>Portfolio.</span>
          </h1>
          <p className="hero-description">
            Webアプリ、モバイルアプリ、<span>Steam向けゲームを</span>
            <br />
            企画から実装まで、一人で手がけています。
          </p>
          <div className="hero-actions">
            <Button href="#works" arrow="down">
              制作物を見る
            </Button>
            <a className="text-link" href="#how-i-work">
              開発について
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M4 4l12 12M5 16h11V5" />
              </svg>
            </a>
          </div>
        </div>
        <ParticleArtwork />
      </Container>
    </section>
  );
}
