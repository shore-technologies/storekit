// Checks a running copy of the site image:
//
//   docker run --rm -p 8080:8080 <image>
//   node docs/scripts/check-site.mjs http://127.0.0.1:8080
//
// It requests the pages, the redirects, the 404 page, the cache headers and
// the sitemap that the metrics collection reads. Exit status 1 when a check
// fails.
import http from "node:http";
import https from "node:https";

const base = new URL(process.argv[2] ?? "http://127.0.0.1:8080");
const SITE = "https://storekit.io";
const failures = [];
let checks = 0;

/** One request; redirects are not followed. */
function request(path, headers = {}) {
  const url = new URL(path, base);
  const client = url.protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    const req = client.request(url, { method: "GET", headers }, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () =>
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: Buffer.concat(chunks).toString("utf8"),
        }),
      );
    });
    req.on("error", reject);
    req.setTimeout(15_000, () => req.destroy(new Error(`timeout: ${url}`)));
    req.end();
  });
}

function check(name, ok, detail = "") {
  checks++;
  if (!ok) failures.push(detail ? `${name}: ${detail}` : name);
}

const locations = (xml) =>
  [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => loc);

// Pages
for (const [path, text] of [
  ["/", "Reactive state, stored on chain"],
  ["/get-started/", "Show it in your user interface"],
  ["/justification/", "Minimum balance of a record"],
  ["/roadmap/", "Roadmap"],
  ["/arc-87/", "ARC-87"],
  ["/api/readme/", "API reference"],
]) {
  const page = await request(path);
  check(`${path} answers 200`, page.status === 200, `status ${page.status}`);
  check(
    `${path} is HTML`,
    String(page.headers["content-type"]).startsWith("text/html"),
    String(page.headers["content-type"]),
  );
  check(`${path} has its text`, page.body.includes(text), `no "${text}"`);
}

// A hashed asset of the landing page is cached for a year.
const landing = await request("/");
const asset = landing.body.match(/["'(](\/_astro\/[^"')\s]+)/)?.[1];
check("the landing page names a hashed asset", asset !== undefined);
if (asset) {
  const file = await request(asset);
  check(`${asset} answers 200`, file.status === 200, `status ${file.status}`);
  check(
    `${asset} is immutable`,
    file.headers["cache-control"] === "public, max-age=31536000, immutable",
    String(file.headers["cache-control"]),
  );
}
check(
  "a page is revalidated",
  landing.headers["cache-control"] === "no-cache",
  String(landing.headers["cache-control"]),
);

// Redirects
for (const path of ["/deploy", "/deploy/", "/quick-start", "/quick-start/"]) {
  const moved = await request(path);
  check(
    `${path} redirects to the guide`,
    moved.status === 301 && moved.headers.location === "/get-started/",
    `status ${moved.status}, location ${moved.headers.location}`,
  );
}
const www = await request("/roadmap/?a=1", { Host: "www.storekit.io" });
check(
  "www.storekit.io redirects to storekit.io",
  www.status === 301 && www.headers.location === `${SITE}/roadmap/?a=1`,
  `status ${www.status}, location ${www.headers.location}`,
);

// The versions that the selector in the header reads
const versions = await request("/versions.json");
let listed;
try {
  listed = JSON.parse(versions.body);
} catch {
  listed = null;
}
check(
  "/versions.json answers 200",
  versions.status === 200,
  `status ${versions.status}`,
);
check(
  "/versions.json lists its default version at the root",
  Array.isArray(listed?.versions) &&
    listed.versions.some(
      (each) => each.version === listed.default && each.path === "/",
    ),
  versions.body.slice(0, 200),
);
check(
  "the header of the landing page shows the default version",
  landing.body.includes(`data-version="${listed?.default}"`),
);

// A page that does not exist
const missing = await request("/no-such-page/");
check(
  "an unknown page answers 404",
  missing.status === 404,
  `status ${missing.status}`,
);
check(
  "the 404 answer is the site's 404 page",
  missing.body.includes("StoreKit") && missing.body.includes("404"),
);

// robots.txt and the sitemap
const robots = await request("/robots.txt");
check(
  "/robots.txt answers 200",
  robots.status === 200,
  `status ${robots.status}`,
);
check(
  "/robots.txt is plain text",
  String(robots.headers["content-type"]).startsWith("text/plain"),
  String(robots.headers["content-type"]),
);
check(
  "/robots.txt names the sitemap",
  robots.body.split("\n").includes(`Sitemap: ${SITE}/sitemap-index.xml`),
);
check(
  "/robots.txt allows every page",
  // `Disallow:` with no path allows everything.
  !/^Disallow:[ \t]*\S/m.test(robots.body),
);

const index = await request("/sitemap-index.xml");
check(
  "/sitemap-index.xml answers 200",
  index.status === 200,
  `status ${index.status}`,
);
check(
  "/sitemap-index.xml is XML",
  /[/+]xml/.test(String(index.headers["content-type"])),
  String(index.headers["content-type"]),
);
const sitemaps = locations(index.body);
check("the sitemap index lists a sitemap", sitemaps.length > 0);

const pages = [];
for (const sitemap of sitemaps) {
  check(`${sitemap} is on ${SITE}`, sitemap.startsWith(`${SITE}/`));
  const part = await request(new URL(sitemap).pathname);
  check(`${sitemap} answers 200`, part.status === 200, `status ${part.status}`);
  check(
    `${sitemap} is XML`,
    /[/+]xml/.test(String(part.headers["content-type"])),
    String(part.headers["content-type"]),
  );
  pages.push(...locations(part.body));
}

check("the sitemap lists pages", pages.length > 0);
check("the sitemap lists no page twice", new Set(pages).size === pages.length);
for (const path of [
  "/",
  "/get-started/",
  "/justification/",
  "/roadmap/",
  "/time-travel/",
  "/arc-87/",
]) {
  check(`the sitemap lists ${path}`, pages.includes(`${SITE}${path}`));
}
for (const page of pages) {
  const { origin, pathname } = new URL(page);
  check(`${page} is on ${SITE}`, origin === SITE);
  check(
    `${page} is not the 404 page or a redirect`,
    !/^\/(404|deploy|quick-start)(\/|\.html)?$/.test(pathname),
  );
  const answer = await request(pathname);
  check(
    `${page} answers 200`,
    answer.status === 200,
    `status ${answer.status}`,
  );
}

if (failures.length > 0) {
  console.error(
    `${failures.length} of ${checks} checks failed against ${base.origin}:`,
  );
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log(
  `${checks} checks passed against ${base.origin}; the sitemap lists ${pages.length} pages.`,
);
