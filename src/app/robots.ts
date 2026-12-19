import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/gift/"],
      },
    ],
    sitemap: "https://herbarium-1.netlify.app/sitemap.xml",
  };
}
