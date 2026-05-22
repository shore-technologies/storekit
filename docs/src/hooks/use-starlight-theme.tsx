import { useEffect, useState } from "react";

/**
 * Read the current Starlight theme from `document.documentElement.dataset.theme`
 * and re-render whenever it changes. Starlight writes either `"light"` or
 * `"dark"` to that attribute (see node_modules/@astrojs/starlight/components/
 * ThemeProvider.astro).
 */
export function useStarlightTheme(): "light" | "dark" {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof document === "undefined") return "dark";
    return document.documentElement.dataset.theme === "light"
      ? "light"
      : "dark";
  });

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;

    const read = () =>
      setTheme(root.dataset.theme === "light" ? "light" : "dark");

    read();

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.attributeName === "data-theme") {
          read();
          break;
        }
      }
    });
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    return () => observer.disconnect();
  }, []);

  return theme;
}
