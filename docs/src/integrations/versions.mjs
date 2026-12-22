// @ts-check

/**
 * Adds /versions.json to the site: the list of versions that the selector
 * in the header reads, with the one version of the build in it. A site of
 * several versions would put its own list in place of this one.
 *
 * @returns {import('astro').AstroIntegration}
 */
export default function storekitVersions() {
  return {
    name: "storekit-versions",
    hooks: {
      "astro:config:setup": ({ injectRoute }) => {
        injectRoute({
          pattern: "/versions.json",
          entrypoint: "./src/integrations/versions.json.js",
        });
      },
    },
  };
}
