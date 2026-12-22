// @ts-check
// What a build of the site is told through its environment. Without these
// variables the build is the canary documentation.
//
//   STOREKIT_DOCS_VERSION   the version that the pages document: "canary", a
//                           release such as "0.1.0" or a release candidate
//   STOREKIT_DOCS_RELEASED  the day of that release, as YYYY-MM-DD; the day
//                           of the build when it is not set
//   STOREKIT_DOCS_PREVIEW   "1" for a preview, which is not indexed

const versionPattern =
  /^(canary|(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-rc\.[1-9]\d*)?)$/;
const dayPattern = /^\d{4}-\d{2}-\d{2}$/;

/**
 * @param {string} name
 * @param {string} value
 * @param {string} expected
 * @returns {never}
 */
function invalid(name, value, expected) {
  throw new Error(`${name}=${JSON.stringify(value)} is not ${expected}`);
}

const givenVersion = (process.env.STOREKIT_DOCS_VERSION || "canary").replace(
  /^v/,
  "",
);
if (!versionPattern.test(givenVersion)) {
  invalid(
    "STOREKIT_DOCS_VERSION",
    givenVersion,
    '"canary", a version such as 0.1.0 or a release candidate such as 0.1.0-rc.1',
  );
}

/** The version that the pages document. */
export const version = givenVersion;

/** Whether the version is a release: not the canary and not a release candidate. */
export const stable = /^\d+\.\d+\.\d+$/.test(version);

/** canary, rc or release. */
export const channel =
  version === "canary" ? "canary" : stable ? "release" : "rc";

const givenDay =
  process.env.STOREKIT_DOCS_RELEASED || new Date().toISOString().slice(0, 10);
if (
  !dayPattern.test(givenDay) ||
  Number.isNaN(Date.parse(`${givenDay}T00:00:00Z`))
) {
  invalid("STOREKIT_DOCS_RELEASED", givenDay, "a day as YYYY-MM-DD");
}

/** The day of the release, as YYYY-MM-DD. */
export const released = givenDay;

/** Whether the build is a preview. */
export const preview = process.env.STOREKIT_DOCS_PREVIEW === "1";
