// @ts-check
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import tailwindcss from "@tailwindcss/vite";

import starlightLinksValidator from "starlight-links-validator";
import starlightTypeDoc, { typeDocSidebarGroup } from "starlight-typedoc";
import storekitHeadingAnchors from "./src/integrations/heading-anchors.mjs";
import storekitVersions from "./src/integrations/versions.mjs";

// https://astro.build/config
export default defineConfig({
  site: "https://storekit.io",
  // The guide was at /deploy, then at /quick-start.
  redirects: {
    "/deploy": "/get-started/",
    "/quick-start": "/get-started/",
  },
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    storekitHeadingAnchors(),
    storekitVersions(),
    starlight({
      title: "StoreKit",
      favicon: "/favicon.png",
      head: [
        { tag: "meta", attrs: { name: "theme-color", content: "#db5133" } },
        {
          tag: "link",
          attrs: { rel: "icon", href: "/favicon.ico", sizes: "any" },
        },
        {
          tag: "link",
          attrs: {
            rel: "icon",
            href: "/favicon.png",
            type: "image/png",
            sizes: "48x48",
          },
        },
        {
          tag: "link",
          attrs: { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
        },
        {
          tag: "meta",
          attrs: {
            property: "og:image",
            content: "https://storekit.io/social-card.png",
          },
        },
        {
          tag: "meta",
          attrs: { name: "twitter:card", content: "summary_large_image" },
        },
      ],
      logo: {
        src: "./src/assets/logo.png",
      },
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/shore-technologies/storekit",
        },
      ],
      components: {
        Banner: "./src/components/StatusNotice.astro",
        Header: "./src/components/Header.astro",
        Hero: "./src/components/Hero.astro",
        SiteTitle: "./src/components/SiteTitle.astro",
      },
      plugins: [
        // Fails the build on an internal link to a page or heading that
        // does not exist.
        starlightLinksValidator(),
        starlightTypeDoc({
          sidebar: {
            label: "Reference",
            collapsed: true,
          },
          entryPoints: [
            "../packages/core/src/index.ts",
            "../packages/contracts/clients/crate/index.ts",
            "../packages/objects/src/index.ts",
            "../packages/objects/src/schema/index.ts",
            "../packages/history/src/index.ts",
            "../packages/registry/src/index.ts",
          ],
          tsconfig: "../typedoc.tsconfig.json",
          // With a readme, the reference keeps one overview page for each
          // module; without one, the index page links to pages that the
          // plugin removes.
          typeDoc: {
            name: "API reference",
            readme: fileURLToPath(
              new URL("./src/api-overview.md", import.meta.url),
            ),
          },
        }),
      ],
      sidebar: [
        { label: "Get started", slug: "get-started" },
        {
          label: "Guides",
          items: [
            { label: "Schemas", slug: "schemas" },
            { label: "Time Travel", slug: "time-travel" },
            { label: "Registry", slug: "registry" },
          ],
        },
        {
          label: "Standard",
          items: [{ label: "ARC-87", slug: "arc-87" }],
        },
        {
          label: "Project",
          items: [
            { label: "Justification", slug: "justification" },
            { label: "Roadmap", slug: "roadmap" },
          ],
        },
        typeDocSidebarGroup,
      ],
      customCss: ["./src/tailwind.css", "./src/styles/theme.css"],
    }),
  ],
});
