import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";

const edges = Array.from({ length: 16 }, (_, index) => (
  <i
    className="arc-coin-edge"
    style={{ "--arc-edge-angle": `${index * 22.5}deg` } as CSSProperties}
    key={index}
  />
));

function Coin({ position }: { position: "near" | "far" | "high" }) {
  return (
    <div className={`arc-coin arc-coin-${position}`} aria-hidden="true">
      <div className="arc-coin-turn">
        <i className="arc-coin-face" />
        <i className="arc-coin-face arc-coin-back" />
        {edges}
      </div>
    </div>
  );
}

export default function ArcadeStage({
  active,
  ready,
}: {
  active: boolean;
  ready: boolean;
}) {
  const [credits, setCredits] = useState(0);
  const [effect, setEffect] = useState<number | null>(null);
  const kick = useRef<HTMLDivElement>(null);
  const kickAnimation = useRef<Animation | null>(null);
  const burstTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  useEffect(() => {
    return () => {
      kickAnimation.current?.cancel();
    };
  }, [active]);

  useEffect(() => () => clearTimeout(burstTimer.current), []);

  function insertCoin() {
    setCredits((previous) => previous + 1);
    clearTimeout(burstTimer.current);
    if (!active) {
      setEffect(null);
      return;
    }
    setEffect((previous) => (previous ?? 0) + 1);
    burstTimer.current = setTimeout(() => setEffect(null), 850);
    kickAnimation.current?.cancel();
    kickAnimation.current =
      kick.current?.animate(
        [
          { transform: "translateY(0) rotate(0)" },
          { transform: "translateY(-9px) rotate(-2deg)", offset: 0.25 },
          { transform: "translateY(2px) rotate(.8deg)", offset: 0.68 },
          { transform: "translateY(0) rotate(0)" },
        ],
        { duration: 450, easing: "ease-out" },
      ) ?? null;
  }

  function point(event: PointerEvent<HTMLDivElement>) {
    if (!active || event.pointerType !== "mouse") return;
    const stage = event.currentTarget;
    const bounds = stage.getBoundingClientRect();
    stage.style.setProperty(
      "--arc-look-x",
      String((2 * (event.clientX - bounds.left)) / bounds.width - 1),
    );
    stage.style.setProperty(
      "--arc-look-y",
      String((2 * (event.clientY - bounds.top)) / bounds.height - 1),
    );
  }

  return (
    <div
      className="arc-stage"
      onPointerMove={point}
      onPointerLeave={({ currentTarget }) => {
        currentTarget.style.removeProperty("--arc-look-x");
        currentTarget.style.removeProperty("--arc-look-y");
      }}
    >
      <div className="arc-dots" aria-hidden="true" />
      <div className="arc-floor" aria-hidden="true" />
      <div className="arc-halo" aria-hidden="true" />
      <div className="arc-space" aria-hidden="true">
        <i className="arc-twinkle arc-twinkle-one" />
        <i className="arc-twinkle arc-twinkle-two" />
        <i className="arc-twinkle arc-twinkle-three" />
        <i className="arc-twinkle arc-twinkle-four" />
        <i className="arc-twinkle arc-twinkle-five" />
      </div>
      <Coin position="high" />
      <Coin position="far" />
      <div className="arc-machine">
        <div className="arc-look">
          <div className="arc-float">
            <div ref={kick} className="arc-kick">
              <Image
                className="arc-cabinet"
                src="/images/arcade/cabinet.webp"
                alt="黄緑のピクセルエイリアンが画面に浮かぶ、オレンジ色のアーケード筐体"
                width={1080}
                height={1080}
                sizes="(min-width: 1440px) 540px, (min-width: 760px) 38vw, (min-width: 520px) 380px, 82vw"
                loading="eager"
                fetchPriority="high"
              />
              {effect !== null && active && (
                <div key={effect} className="arc-bonus" aria-hidden="true">
                  <span className="arc-incoming-coin" />
                  <span className="arc-plus">+1</span>
                  <i className="arc-spray" />
                  <i className="arc-spray" />
                  <i className="arc-spray" />
                  <i className="arc-spray" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Coin position="near" />
      <button
        className="arc-insert"
        type="button"
        onClick={insertCoin}
        disabled={!ready}
        aria-label="コインを入れる"
      >
        <span className="arc-token-symbol" aria-hidden="true" />
        <span className="arc-coin-label" lang="en">
          INSERT COIN
        </span>
        <span className="arc-credit" aria-hidden="true">
          <small>CREDIT</small>
          <b>{String(credits).padStart(2, "0")}</b>
        </span>
      </button>
      <span
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        クレジット {credits}
      </span>
    </div>
  );
}
