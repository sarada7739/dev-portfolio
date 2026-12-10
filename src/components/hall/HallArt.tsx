import Image from "next/image";
import type { Exhibit } from "@/components/spatial/SpatialCatalogue";

export type HallItem = Exhibit;
export const serial = (index: number) => String(index + 1).padStart(2, "0");

export function HallArt({
  item,
  index,
  sizes,
}: {
  item: HallItem;
  index: number;
  sizes: string;
}) {
  return (
    <span className="hall-art" aria-hidden="true">
      <span className="hall-print-image">
        {item.image && <Image src={item.image} alt="" fill sizes={sizes} />}
      </span>
      <span className="hall-print-number">N° {serial(index)}</span>
      <span className="hall-print-title">{item.title}</span>
    </span>
  );
}

type IconName =
  "lantern" | "bookmark" | "search" | "versions" | "close" | "arrow" | "remove";
export function Icon({ name }: { name: IconName }) {
  const paths = {
    lantern: (
      <>
        <path d="m7 7 5-4 5 4M5.5 8.5h13L17 19l-5 2-5-2zM9 9l1 9m5-9-1 9M6.5 19h11" />
        <path d="M10 4V3a2 2 0 0 1 4 0v1" />
      </>
    ),
    bookmark: <path d="M6 3.5h12v17l-6-4.1-6 4.1z" />,
    search: (
      <>
        <circle cx="10" cy="10" r="6.2" />
        <path d="m14.6 14.6 5 5" />
      </>
    ),
    versions: (
      <>
        <rect x="3.5" y="3.5" width="6" height="6" rx=".5" />
        <rect x="14.5" y="3.5" width="6" height="6" rx=".5" />
        <rect x="3.5" y="14.5" width="6" height="6" rx=".5" />
        <rect x="14.5" y="14.5" width="6" height="6" rx=".5" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    arrow: <path d="M3 12h17m-7-7 7 7-7 7" />,
    remove: (
      <>
        <path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7" />
      </>
    ),
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
