// Box Constants
export const MAX_BOX_SIZE = 1024n * 32n;
export const MAX_KEY_SIZE = 64n;
export const MIN_BALANCE = 100_000n;
export const PER_BOX = 2500n;
export const PER_UNIT = 400n;
export const PREFIX = "o_";
// The version tags of a schema app: `v_<tag>` holds a 32-byte layout hash.
export const VERSION_PREFIX = "v_";
// Content-addressed schema documents: `d_` followed by the 32-byte layout hash.
export const SCHEMA_PREFIX = "d_";
// Characters that force a path segment to be escaped as `${...}`
export const RESERVED_CHARACTERS = [".", "[", "]", "$", "{"] as const;

// ABI Constants
export const MAX_ABI_SIZE = 2048n;

// Transaction Constants
export const GROUP_SIZE = 16;
