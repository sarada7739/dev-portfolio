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
      <span className="hall-print-title" data-long={item.title.length > 10}>
        {item.title}
      </span>
    </span>
  );
}

type IconName =
  | "lantern"
  | "bookmark"
  | "search"
  | "versions"
  | "close"
  | "arrow"
  | "remove"
  | "gallery"
  | "list"
  | "expand"
  | "mouse"
  | "spark";
export function Icon({ name }: { name: IconName }) {
  const paths = {
    lantern: (
      <>
        <path d="M10 4a2 2 0 1 1 4 0M4 8l8-4 8 4H4Zm1 1 2.5 10h9L19 9M6.5 19h11L12 22z" />
        <path d="m12 9.5 2 5-2 3.5-2-3.5z" fill="currentColor" stroke="none" />
      </>
    ),
    gallery: (
      <path d="M2 8l10-5 10 5H2Zm3 3v7m4.6-7v7m4.8-7v7m4.6-7v7M2 21h20" />
    ),
    list: <path d="M8 5h13M8 12h13M8 19h13M3 5h.7M3 12h.7M3 19h.7" />,
    expand: <path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6" />,
    mouse: (
      <>
        <rect x="5" y="2" width="14" height="20" rx="7" />
        <path d="M12 6v4" />
      </>
    ),
    spark: (
      <path
        d="M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0Z"
        fill="currentColor"
        stroke="none"
      />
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
