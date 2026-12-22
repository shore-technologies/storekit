// The list of versions of the site: the version of the build, at the root.
import { channel, version } from "../data/build.mjs";

export function GET() {
  const list = {
    default: version,
    versions: [{ version, channel, path: "/" }],
  };
  return new Response(JSON.stringify(list, null, "\t") + "\n", {
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}
