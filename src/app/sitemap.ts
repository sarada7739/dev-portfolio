import type { MetadataRoute } from "next";
import { site } from "@/data";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: site.url,
      lastModified: new Date(),
    },
    { url: `${site.url}/versions` },
    { url: `${site.url}/hall` },
    { url: `${site.url}/3d` },
    { url: `${site.url}/arcade` },
  ];
}
