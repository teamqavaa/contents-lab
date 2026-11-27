// app/robots.ts — /robots.txt : pages publiques indexables, espaces connectés exclus
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/course/", "/carts", "/checkout", "/qavaa", "/api/"],
    },
    sitemap: "https://learn2ignite.com/sitemap.xml",
  };
}
