// robots.txt tells a crawler where the sitemap is. The build writes the
// sitemap because `site` is set in astro.config.mjs; the metrics collection
// reads the pages of the site from it.
// A preview (STOREKIT_DOCS_PREVIEW=1, see src/data/build.mjs) is not indexed.
import type { APIRoute } from "astro";
import { preview } from "../data/build.mjs";

export const GET: APIRoute = ({ site }) => {
  const lines = [
    "User-agent: *",
    preview ? "Disallow: /" : "Disallow:",
    "",
    `Sitemap: ${new URL("/sitemap-index.xml", site).href}`,
  ];
  return new Response(lines.join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
