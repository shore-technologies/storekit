import {
  GROUP_SIZE,
  MAX_ABI_SIZE,
  MAX_BOX_SIZE,
  MAX_KEY_SIZE,
  MIN_BALANCE,
  PER_BOX,
  PER_UNIT,
  PREFIX,
} from "@store-kit/objects";
import {
  MICROALGOS_PER_ALGO,
  microAlgosToUsd,
  usd,
} from "./justification-format";

export {
  MICROALGOS_PER_ALGO,
  count,
  price,
  ratio,
  usd,
} from "./justification-format";

/**
 * The numbers behind the Justification page: what it costs to keep JSON data
 * in the boxes of an Algorand application, next to the document stores of the
 * clouds (Amazon DynamoDB, Google Cloud Firestore, MongoDB Atlas) and next to
 * traditional storage (Amazon RDS, Amazon S3).
 *
 * Every price is a named constant with its source. The page and its charts
 * read the values from this file; no figure is typed in the page.
 *
 * Three kinds of figures, and the page says which is which:
 * - quoted: a price that a provider publishes, with its source;
 * - measured: `MEASURED`, the output of `scripts/measure-storage.ts`;
 * - computed: from the constants of the protocol, with the formulas below,
 *   which reproduce every measured row exactly (`assertModelMatches`).
 */

/** The day the prices below were read. */
export const PRICES_READ_ON = "20 December 2026";
/** The AWS region of every AWS price below: US East (N. Virginia). */
export const AWS_REGION = "us-east-1";
/** The Google Cloud location of the Firestore prices below: Iowa. */
export const FIRESTORE_REGION = "us-central1";

export const SOURCES = {
  dynamo: "https://aws.amazon.com/dynamodb/pricing/on-demand/",
  dynamoPriceList:
    "https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonDynamoDB/current/us-east-1/index.csv",
  dynamoUnits:
    "https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/read-write-operations.html",
  firestore: "https://cloud.google.com/firestore/pricing",
  atlas: "https://www.mongodb.com/pricing",
  s3: "https://aws.amazon.com/s3/pricing/",
  s3PriceList:
    "https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonS3/current/us-east-1/index.json",
  rds: "https://aws.amazon.com/rds/postgresql/pricing/",
  rdsPriceList:
    "https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonRDS/current/us-east-1/index.csv",
  rdsStorage:
    "https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_Storage.html",
  algorandNodes: "https://dev.algorand.co/nodes/types",
  algorandStorage:
    "https://dev.algorand.co/concepts/smart-contracts/storage/overview",
  nodely: "https://nodely.io/pricing",
  nodelyUnits: "https://nodely.io/docs/access/nwu/",
  stateProofs: "https://dev.algorand.co/concepts/protocol/state-proofs/",
  txnMerkle:
    "https://github.com/algorand/go-algorand/blob/master/data/bookkeeping/txn_merkle.go",
  signedTxnInBlock:
    "https://github.com/algorand/go-algorand/blob/master/data/transactions/signedtxn.go",
  evalDelta:
    "https://github.com/algorand/go-algorand/blob/master/data/transactions/teal.go",
  lightBlockHeader:
    "https://github.com/algorand/go-algorand/blob/master/data/bookkeeping/lightBlockHeader.go",
} as const;

// ---------------------------------------------------------------------------
// The assumption
// ---------------------------------------------------------------------------

/**
 * ASSUMPTION, not a quoted market price: the US dollars that one ALGO is
 * worth. Algorand charges in ALGO; this one constant turns those amounts into
 * dollars so that they can stand next to the prices of the clouds. The page is
 * built with it, and the slider of the page starts from it.
 */
export const ASSUMED_USD_PER_ALGO = 0.2;
/** The range and the step of the slider of the page, in US dollars for one ALGO. */
export const USD_PER_ALGO_RANGE = { min: 0.05, max: 2, step: 0.01 } as const;

// ---------------------------------------------------------------------------
// Amazon DynamoDB, on-demand, Standard table class, us-east-1, in US dollars
// Source: AWS Price List file for AmazonDynamoDB (SOURCES.dynamoPriceList),
// published 2026-12-10, read 2026-12-20. The pricing page is SOURCES.dynamo.
// ---------------------------------------------------------------------------

/** "$0.625 per million write request units (N. Virginia)" (PayPerRequest). */
export const DYNAMO_USD_PER_WRITE_UNIT = 0.625 / 1_000_000;
/** "$0.125 per million read request units (N. Virginia)" (PayPerRequest). */
export const DYNAMO_USD_PER_READ_UNIT = 0.125 / 1_000_000;
/** "$0.25 per GB-Month of storage used beyond first 25 free GB-Months". */
export const DYNAMO_USD_PER_GB_MONTH = 0.25;
/** "$0.00 per GB-Month of storage for first 25 free GB-Months": not applied on the page. */
export const DYNAMO_FREE_GB = 25;
/**
 * A write request unit writes an item of up to 1 KB, and an update is billed
 * by the size of the whole item. From the developer guide of DynamoDB
 * (SOURCES.dynamoUnits); read on 2026-12-20 in excerpts of a search result,
 * not on the page itself.
 */
export const DYNAMO_BYTES_PER_WRITE_UNIT = 1024;
/** A read request unit reads an item of up to 4 KB with strong consistency. Same source. */
export const DYNAMO_BYTES_PER_READ_UNIT = 4096;

// ---------------------------------------------------------------------------
// Google Cloud Firestore, Standard edition, Iowa (us-central1), in US dollars
// Source: SOURCES.firestore, read 2026-12-20; us-central1 is the location that
// the page shows first. Prices beyond the free quota.
// ---------------------------------------------------------------------------

/** "Document Writes ... $0.09 per 100,000 documents". */
export const FIRESTORE_USD_PER_WRITE = 0.09 / 100_000;
/** "Document Reads ... $0.03 per 100,000 documents". */
export const FIRESTORE_USD_PER_READ = 0.03 / 100_000;
/** "Document Deletes ... $0.01 per 100,000 documents". */
export const FIRESTORE_USD_PER_DELETE = 0.01 / 100_000;
/** "Stored Data ... $0.000205479" for each GiB in an hour, which is $0.15 in a month of 730 hours. */
export const FIRESTORE_USD_PER_GIB_HOUR = 0.000205479;
/** The free quota of a day, which the page does not apply: reads, writes, and 1 GiB stored. */
export const FIRESTORE_FREE = {
  reads: 50_000,
  writes: 20_000,
  gib: 1,
} as const;

// ---------------------------------------------------------------------------
// MongoDB Atlas, in US dollars
// Source: SOURCES.atlas, read 2026-12-20. The page names no region for these.
// ---------------------------------------------------------------------------

/** Flex: "$0.01/hour", as the page rounds it. */
export const ATLAS_FLEX_USD_PER_HOUR = 0.01;
/** Flex: "Up to $30/month". */
export const ATLAS_FLEX_USD_PER_MONTH_CAP = 30;
/** Flex: "5GB of storage". */
export const ATLAS_FLEX_GB = 5;
/** Dedicated: "$0.08/hour", the smallest tier (M10). */
export const ATLAS_DEDICATED_USD_PER_HOUR = 0.08;
/** Dedicated: "Starts at $56.94/month". */
export const ATLAS_DEDICATED_USD_PER_MONTH = 56.94;

// ---------------------------------------------------------------------------
// Amazon S3 Standard, us-east-1, in US dollars
// Source: AWS Price List file for AmazonS3 (SOURCES.s3PriceList), published
// 2026-12-14, read 2026-12-20. The pricing page is SOURCES.s3.
// ---------------------------------------------------------------------------

/** "$0.023 per GB - first 50 TB / month of storage used" (TimedStorage-ByteHrs). */
export const S3_USD_PER_GB_MONTH = 0.023;
/** "$0.005 per 1,000 PUT, COPY, POST, or LIST requests" (Requests-Tier1). */
export const S3_USD_PER_PUT = 0.005 / 1_000;
/** "$0.004 per 10,000 GET and all other requests" (Requests-Tier2). */
export const S3_USD_PER_GET = 0.004 / 10_000;

// ---------------------------------------------------------------------------
// Amazon RDS for PostgreSQL, Single-AZ, on demand, us-east-1, in US dollars
// Source: AWS Price List file for AmazonRDS (SOURCES.rdsPriceList), published
// 2026-12-18, read 2026-12-20. The pricing page is SOURCES.rds.
// ---------------------------------------------------------------------------

/** The smallest current-generation instance class. */
export const RDS_INSTANCE = "db.t4g.micro";
/** "$0.016 per RDS db.t4g.micro Single-AZ instance hour (or partial hour) running PostgreSQL". */
export const RDS_USD_PER_HOUR = 0.016;
/** "$0.115 per GB-month of provisioned GP3 storage running PostgreSQL". */
export const RDS_USD_PER_GB_MONTH = 0.115;
/**
 * The smallest gp3 volume of RDS for PostgreSQL, in GB: "20–399 GiB" in the
 * storage table of the RDS user guide (SOURCES.rdsStorage), read 2026-12-20.
 */
export const RDS_MIN_STORAGE_GB = 20;
/** Hours of a month, as AWS counts them in its examples: 8,760 / 12. */
export const HOURS_PER_MONTH = 730;

// ---------------------------------------------------------------------------
// Algorand, in microAlgos
// Sources: the constants of `@store-kit/objects`, which the library charges
// with, and "On-Chain Storage" of the Algorand Developer Portal
// (SOURCES.algorandStorage), read 2026-12-20.
// ---------------------------------------------------------------------------

/** Minimum balance of one box, before its bytes: `PER_BOX`. */
export const BOX_BASE = Number(PER_BOX);
/** Minimum balance of each byte of a box name and a box value: `PER_UNIT`. */
export const BOX_PER_BYTE = Number(PER_UNIT);
/** Minimum balance of any account, here the account of the application: `MIN_BALANCE`. */
export const ACCOUNT_MIN_BALANCE = Number(MIN_BALANCE);
/** Minimum balance that the creator holds for each application created. */
export const APP_BASE = 100_000;
/** Minimum balance of one integer of global state: 25,000 + 3,500. */
export const APP_PER_UINT = 28_500;
/** Minimum balance of one byte slice of global state: 25,000 + 25,000. */
export const APP_PER_BYTE_SLICE = 50_000;
/** Global state of the Crate application of a store: `packages/contracts/artifacts/Crate.arc56.json`. */
export const CRATE_GLOBAL_STATE = { uints: 1, byteSlices: 3 } as const;
/** The minimum fee of one transaction. */
export const MIN_FEE = 1_000;

/** The most bytes that one box holds: `MAX_BOX_SIZE`. */
export const BOX_LIMIT = Number(MAX_BOX_SIZE);
/** The most bytes of a box name: `MAX_KEY_SIZE`. */
export const NAME_LIMIT = Number(MAX_KEY_SIZE);
/** The most bytes that StoreKit sends in one application call: `MAX_ABI_SIZE`. */
export const CALL_LIMIT = Number(MAX_ABI_SIZE);
/** The most transactions of one atomic group: `GROUP_SIZE`. */
export const GROUP_LIMIT = GROUP_SIZE;

/**
 * The deposit of the application of a store, without its boxes, in
 * microAlgos: what the creator holds for the application and its global
 * state, and the minimum balance of the application account. Computed.
 */
export const APP_DEPOSIT =
  APP_BASE +
  APP_PER_UINT * CRATE_GLOBAL_STATE.uints +
  APP_PER_BYTE_SLICE * CRATE_GLOBAL_STATE.byteSlices +
  ACCOUNT_MIN_BALANCE;

// ---------------------------------------------------------------------------
// Nodely, an Algorand API provider
// Source: SOURCES.nodely and SOURCES.nodelyUnits, read 2026-12-20. The page
// says that these limits apply from 15 December 2026.
// ---------------------------------------------------------------------------

/** Free plan: "256,000 NWU or 2 GB daily", no account and no key. */
export const NODELY_FREE_UNITS_PER_DAY = 256_000;
/** Free plan: "30 NWU/s". */
export const NODELY_FREE_UNITS_PER_SECOND = 30;
/** "Ordinary Algod read": 1 NWU. A box read is an ordinary algod read. */
export const NODELY_UNITS_PER_READ = 1;
/** Boost plan: "$32 / month, excl. VAT". */
export const NODELY_BOOST_USD_PER_MONTH = 32;
/** Boost plan: "512,000 NWU and 4 GB daily per project". */
export const NODELY_BOOST_UNITS_PER_DAY = 512_000;
/** Unlimited plan: "$256 / month, excl. VAT", "No daily quota". */
export const NODELY_UNLIMITED_USD_PER_MONTH = 256;

// ---------------------------------------------------------------------------
// The measurement
// ---------------------------------------------------------------------------

/** The three layouts of an array of records in a store. */
export type Layout = "field" | "record" | "list";

export const LAYOUTS: Record<Layout, { name: string; schema: string }> = {
  field: { name: "Box per field", schema: "the default" },
  record: { name: "Box per record", schema: '"x-storekit-box": "whole"' },
  list: { name: "Record list", schema: '"x-storekit-list": "superbox"' },
};

/**
 * The record of the measurement: two uint64 and 32 bytes of text, 48 bytes.
 * In the store it is an item of the array `rows`.
 */
export const RECORD = {
  bytes: 48,
  path: "rows",
  fields: [
    { name: "at", bytes: 8 },
    { name: "grams", bytes: 8 },
    { name: "note", bytes: 32 },
  ],
} as const;

/**
 * MEASURED with `scripts/measure-storage.ts` on 22 December 2026, on a
 * LocalNet whose protocol constants are those of MainNet. One row is one save
 * of `records` records into a store whose application, and for the list whose
 * empty list, existed before. The list is in the `superbox` layout. `deposit` is what the save added to the minimum
 * balance of the application account, `fees` what the transactions of the
 * save cost, both in microAlgos. After every save the application account
 * held exactly its minimum balance.
 */
export const MEASURED = {
  on: "22 December 2026",
  network: "LocalNet, with the protocol constants of MainNet",
  script: "scripts/measure-storage.ts",
  rows: [
    {
      layout: "field",
      records: 16,
      bytes: 768,
      boxes: 48,
      deposit: 691_100,
      fees: 50_000,
      transactions: 50,
    },
    {
      layout: "record",
      records: 16,
      bytes: 768,
      boxes: 16,
      deposit: 401_500,
      fees: 18_000,
      transactions: 18,
    },
    {
      layout: "list",
      records: 16,
      bytes: 768,
      boxes: 2,
      deposit: 314_900,
      fees: 2_000,
      transactions: 2,
    },
    {
      layout: "field",
      records: 100,
      bytes: 4_800,
      boxes: 300,
      deposit: 4_412_300,
      fees: 302_000,
      transactions: 302,
    },
    {
      layout: "record",
      records: 100,
      bytes: 4_800,
      boxes: 100,
      deposit: 2_560_300,
      fees: 102_000,
      transactions: 102,
    },
    {
      layout: "list",
      records: 100,
      bytes: 4_800,
      boxes: 4,
      deposit: 1_943_100,
      fees: 4_000,
      transactions: 4,
    },
    {
      layout: "field",
      records: 1_000,
      bytes: 48_000,
      boxes: 3_000,
      deposit: 45_362_300,
      fees: 3_002_000,
      transactions: 3_002,
    },
    {
      layout: "record",
      records: 1_000,
      bytes: 48_000,
      boxes: 1_000,
      deposit: 26_050_300,
      fees: 1_002_000,
      transactions: 1_002,
    },
    {
      layout: "list",
      records: 1_000,
      bytes: 48_000,
      boxes: 27,
      deposit: 19_406_600,
      fees: 27_000,
      transactions: 27,
    },
  ],
} as const satisfies {
  on: string;
  network: string;
  script: string;
  rows: readonly Cost[];
};

/** What one save of records costs. */
export interface Cost {
  layout: Layout;
  records: number;
  /** Bytes of the records themselves. */
  bytes: number;
  boxes: number;
  /** MicroAlgos added to the minimum balance of the application account. Refundable. */
  deposit: number;
  /** MicroAlgos of the fees of the transactions. Spent. */
  fees: number;
  transactions: number;
}

/**
 * MEASURED on the same day and network, by the same script: the fees of a
 * save that changes one record in the middle of the list, and of a save that
 * removes it, in microAlgos. A list call names the page and the place of its
 * record, so the contract does not search for it: the fees were the same at
 * each of `records`. The removal pays for three transactions: the call, the
 * call that takes the freed deposit back, and the payment of that one.
 */
export const LIST_CHANGE_FEES = {
  records: [16, 100, 1_000],
  set: 1_000,
  remove: 3_000,
} as const;

/** `LIST_CHANGE_FEES` as a sentence part. */
export const LIST_CHANGE_FEES_TEXT = `${LIST_CHANGE_FEES.set.toLocaleString(
  "en",
)} microAlgos to change one record and ${LIST_CHANGE_FEES.remove.toLocaleString(
  "en",
)} to remove one, at ${LIST_CHANGE_FEES.records
  .map((records) => records.toLocaleString("en"))
  .join(", ")
  .replace(/, ([^,]*)$/, " and $1")} records alike`;

/**
 * MEASURED on the same day and network, by the same script: the save of
 * 1,000 records into a list of each of the other two layouts, which keep
 * every record in a slot of its own. `deposit` and `fees` are microAlgos.
 * The fees are not whole transactions: the transaction composer rounds the
 * share of each transaction of a group up.
 */
export const OTHER_LIST_LAYOUTS = [
  {
    schema: '"x-storekit-list": "packedlist"',
    records: 1_000,
    boxes: 25,
    deposit: 19_467_200,
    fees: 84_008,
    transactions: 29,
  },
  {
    schema: '"x-storekit-list": "orderedlist"',
    records: 1_000,
    boxes: 27,
    deposit: 20_282_600,
    fees: 91_000,
    transactions: 28,
  },
] as const;

/**
 * The most bytes of records that StoreKit puts in one page box of a list:
 * what the arguments of one call carry. The contract takes pages of up to
 * 2,048 bytes.
 */
export const LIST_PAGE_BYTES = 1_900;
/** Whole records in one page box of a list. */
export const RECORDS_PER_LIST_BOX = Math.floor(LIST_PAGE_BYTES / RECORD.bytes);

// ---------------------------------------------------------------------------
// The formulas: the same costs from the constants of the protocol
// ---------------------------------------------------------------------------

/** The deposit of one box, in microAlgos: 2,500 + 400 for each byte of name and value. */
export const boxDeposit = (name: number, value: number) =>
  BOX_BASE + BOX_PER_BYTE * (name + value);

/** Calls `visit` for each number of decimal digits of the indexes 0 to `length - 1`, with how many have it. */
const byDigits = (
  length: number,
  visit: (digits: number, indexes: number) => void,
) => {
  for (let digits = 1, from = 0; from < length; digits++) {
    const to = Math.min(length, 10 ** digits);
    visit(digits, to - from);
    from = to;
  }
};

const PATH = PREFIX.length + RECORD.path.length;
/** The box that holds the empty array before the save, `o_rows` with the value `[]`. The save removes it. */
const EMPTY_ARRAY_BOX = boxDeposit(PATH, 2);
/** Bytes that each page box adds to the meta box of a list: its number and its length. */
const LIST_METADATA_BYTES_PER_BOX = 4;
/** Bytes of the name of a page box of a list around its number: `s_rows[` and `]`. */
const LIST_NAME = PATH + 2;
/** Transactions of a keyed save beside those that write the boxes. */
const KEYED_EXTRA_TRANSACTIONS = 2;

/**
 * COMPUTED: what a save of `records` records costs in a layout, from the
 * constants of the protocol and the names of the boxes. It gives exactly the
 * figures of `MEASURED` for the sizes that were measured.
 */
export const computed = (layout: Layout, records: number): Cost => {
  const bytes = records * RECORD.bytes;
  let boxes = 0;
  let deposit = 0;
  let transactions = 0;

  if (layout === "list") {
    const dataBoxes = Math.ceil(records / RECORDS_PER_LIST_BOX);
    byDigits(dataBoxes, (digits, indexes) => {
      deposit +=
        indexes *
        (boxDeposit(LIST_NAME + digits, 0) +
          BOX_PER_BYTE * LIST_METADATA_BYTES_PER_BOX);
    });
    deposit += BOX_PER_BYTE * bytes;
    // The meta box and the pages; the payment and one call for each page.
    boxes = dataBoxes + 1;
    transactions = dataBoxes + 1;
  } else {
    byDigits(records, (digits, indexes) => {
      // `o_rows[N]`, and for a field `.` and its name after it.
      const item = PATH + 2 + digits;
      deposit +=
        indexes *
        (layout === "record"
          ? boxDeposit(item, RECORD.bytes)
          : RECORD.fields.reduce(
              (sum, field) =>
                sum + boxDeposit(item + 1 + field.name.length, field.bytes),
              0,
            ));
    });
    deposit -= EMPTY_ARRAY_BOX;
    boxes = records * (layout === "record" ? 1 : RECORD.fields.length);
    transactions = boxes + KEYED_EXTRA_TRANSACTIONS;
  }

  return {
    layout,
    records,
    bytes,
    boxes,
    deposit,
    fees: transactions * MIN_FEE,
    transactions,
  };
};

/** Stops the build when the formulas no longer give the measured figures. */
const assertModelMatches = () => {
  for (const row of MEASURED.rows) {
    const model = computed(row.layout, row.records);
    for (const key of ["bytes", "boxes", "deposit", "fees"] as const) {
      if (model[key] !== row[key]) {
        throw new Error(
          `Justification: ${row.layout} of ${row.records} records: computed ${key} ${model[key]}, measured ${row[key]}`,
        );
      }
    }
  }
};
assertModelMatches();

/** The measured row of a layout and a number of records. */
export const measured = (layout: Layout, records: number): Cost => {
  const row = MEASURED.rows.find(
    (entry) => entry.layout === layout && entry.records === records,
  );
  if (!row) throw new Error(`Not measured: ${layout}, ${records} records`);
  return row;
};

/** The numbers of records that were measured. */
export const MEASURED_RECORDS: number[] = [
  ...new Set(MEASURED.rows.map((row) => row.records)),
];

/** MicroAlgos that a save takes out of the account: the deposit and the fees. */
export const outlay = (cost: Cost) => cost.deposit + cost.fees;

export const toAlgo = (microAlgos: number) => microAlgos / MICROALGOS_PER_ALGO;
/** MicroAlgos in US dollars, at `ASSUMED_USD_PER_ALGO`. */
export const toUsd = (microAlgos: number) =>
  microAlgosToUsd(microAlgos, ASSUMED_USD_PER_ALGO);

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

/** An amount of microAlgos in ALGO. */
export const algo = (microAlgos: number) =>
  `${toAlgo(microAlgos).toLocaleString("en", { maximumFractionDigits: 4 })} ALGO`;

export const KB = 1024;
export const MB = 1024 * KB;
export const GB = 1024 * MB;

/** A size in the largest unit that keeps it at one or more. */
export const size = (bytes: number) => {
  const [unit, name] =
    bytes >= GB
      ? [GB, "GB"]
      : bytes >= MB
        ? [MB, "MB"]
        : bytes >= KB
          ? [KB, "KB"]
          : [1, "bytes"];
  return `${(bytes / unit).toLocaleString("en", { maximumFractionDigits: 1 })} ${name}`;
};

/** A tick of a dollar axis with a logarithmic scale. */
export const usdTick = (value: number) =>
  value >= 1
    ? `$${Math.round(value).toLocaleString("en")}`
    : `$${value.toFixed(Math.max(0, -Math.floor(Math.log10(value))))}`;

/** A tick of an axis in ALGO. */
export const algoTick = (microAlgos: number) =>
  toAlgo(microAlgos).toLocaleString("en", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 3,
  });

const COLORS = {
  field: "var(--sl-color-text-accent)",
  record: "var(--sl-color-gray-2)",
  list: "var(--storekit-sky)",
  spent: "var(--storekit-amber)",
  dynamo: "var(--storekit-grass)",
  document: "var(--storekit-sky)",
  firestore: "var(--sl-color-gray-3)",
  atlas: "var(--sl-color-white)",
  rds: "var(--sl-color-white)",
  s3: "var(--storekit-grass)",
} as const;

/** A point of a chart. One with `microAlgos` follows the price of ALGO. */
export interface ChartPoint {
  x: number;
  y: number;
  microAlgos?: number;
}

/** A point of a chart for an amount in ALGO: in dollars at the assumption, and in microAlgos for the slider. */
const algoPoint = (x: number, microAlgos: number): ChartPoint => ({
  x,
  y: toUsd(microAlgos),
  microAlgos,
});

// ---------------------------------------------------------------------------
// The document stores: what they bill
// ---------------------------------------------------------------------------

const MONTHS_PER_YEAR = 12;
const DAYS_PER_MONTH = 365 / 12;

/** Write request units of DynamoDB for one write of an item of `bytes` bytes. */
export const dynamoWriteUnits = (bytes: number) =>
  Math.max(1, Math.ceil(bytes / DYNAMO_BYTES_PER_WRITE_UNIT));

/**
 * DynamoDB on-demand: each record written once as one item, and the storage
 * of the bytes of the records for `years`, in US dollars. The names of the
 * attributes and the overhead of an item are not counted, which favours
 * DynamoDB.
 */
export const dynamoUsd = (records: number, years: number) =>
  records * dynamoWriteUnits(RECORD.bytes) * DYNAMO_USD_PER_WRITE_UNIT +
  ((records * RECORD.bytes) / GB) *
    DYNAMO_USD_PER_GB_MONTH *
    MONTHS_PER_YEAR *
    years;

/** One GiB in Firestore for a month of `HOURS_PER_MONTH` hours, in US dollars. */
export const FIRESTORE_USD_PER_GIB_MONTH =
  Math.round(FIRESTORE_USD_PER_GIB_HOUR * HOURS_PER_MONTH * 1000) / 1000;

/**
 * Firestore: each record written once as one document, and the storage of
 * the bytes of the records for `years`, in US dollars. The names of the
 * fields and the indexes are not counted, which favours Firestore.
 */
export const firestoreUsd = (records: number, years: number) =>
  records * FIRESTORE_USD_PER_WRITE +
  ((records * RECORD.bytes) / GB) *
    FIRESTORE_USD_PER_GIB_MONTH *
    MONTHS_PER_YEAR *
    years;

/** One month of an Atlas Flex cluster at its hourly price, in US dollars. Busy clusters pay up to the cap. */
export const ATLAS_FLEX_USD_PER_MONTH =
  ATLAS_FLEX_USD_PER_HOUR * HOURS_PER_MONTH;

export const atlasFlexUsd = (years: number) =>
  ATLAS_FLEX_USD_PER_MONTH * MONTHS_PER_YEAR * years;

export const atlasDedicatedUsd = (years: number) =>
  ATLAS_DEDICATED_USD_PER_MONTH * MONTHS_PER_YEAR * years;

// ---------------------------------------------------------------------------
// Case 1: data that never changes
// ---------------------------------------------------------------------------

export const YEARS = [1, 2, 3, 5, 10];
export const LAST_YEAR = YEARS.at(-1)!;
/** The dataset of the first chart and of the table of years: the largest that was measured. */
export const CHART_RECORDS = Math.max(...MEASURED_RECORDS);
export const CHART_BYTES = CHART_RECORDS * RECORD.bytes;

/** The measured saves of `CHART_RECORDS` records, by layout. */
export const CHART_COSTS = {
  field: measured("field", CHART_RECORDS),
  record: measured("record", CHART_RECORDS),
  list: measured("list", CHART_RECORDS),
};

/** Money out of the account after each year for `CHART_RECORDS` records, in US dollars. */
export const cumulativeSeries = [
  {
    name: "Atlas Flex",
    color: COLORS.atlas,
    points: YEARS.map((x) => ({ x, y: atlasFlexUsd(x) })),
  },
  {
    name: "StoreKit, box per field: deposit and fees",
    color: COLORS.field,
    points: YEARS.map((x) => algoPoint(x, outlay(CHART_COSTS.field))),
  },
  {
    name: "StoreKit, record list: deposit and fees",
    color: COLORS.list,
    points: YEARS.map((x) => algoPoint(x, outlay(CHART_COSTS.list))),
  },
  {
    name: "StoreKit, record list: fees only, after the deposit is refunded",
    color: COLORS.spent,
    points: YEARS.map((x) => algoPoint(x, CHART_COSTS.list.fees)),
  },
  {
    name: "Firestore",
    color: COLORS.firestore,
    points: YEARS.map((x) => ({ x, y: firestoreUsd(CHART_RECORDS, x) })),
  },
  {
    name: "DynamoDB on-demand",
    color: COLORS.dynamo,
    points: YEARS.map((x) => ({ x, y: dynamoUsd(CHART_RECORDS, x) })),
  },
];

/** What the document stores bill for `CHART_RECORDS` records over the years, in US dollars. */
export const yearsTable = [1, 5, LAST_YEAR].map((years) => ({
  years,
  dynamo: dynamoUsd(CHART_RECORDS, years),
  firestore: firestoreUsd(CHART_RECORDS, years),
  flex: atlasFlexUsd(years),
  dedicated: atlasDedicatedUsd(years),
}));

// ---------------------------------------------------------------------------
// Case 2: updating one field
// ---------------------------------------------------------------------------

/** One changed box of the same size: one transaction fee, no change of the deposit. Protocol constant. */
export const UPDATE_FEE = MIN_FEE;
/** What one more byte of a value adds to the deposit, and one byte less releases. */
export const DEPOSIT_PER_BYTE = BOX_PER_BYTE;

/** The larger document of the update case: the `CHART_RECORDS` records as one JSON document. */
export const DOCUMENT_BYTES = CHART_BYTES;
/** Write request units of DynamoDB to change one field of that document, kept as one item. */
export const DOCUMENT_WRITE_UNITS = dynamoWriteUnits(DOCUMENT_BYTES);
/** What one change of one field costs, in US dollars. The box is in microAlgos. */
export const UPDATE = {
  boxMicroAlgos: UPDATE_FEE,
  dynamoRecord: dynamoWriteUnits(RECORD.bytes) * DYNAMO_USD_PER_WRITE_UNIT,
  dynamoDocument: DOCUMENT_WRITE_UNITS * DYNAMO_USD_PER_WRITE_UNIT,
  firestore: FIRESTORE_USD_PER_WRITE,
};

export const UPDATES_PER_MONTH = [100, 1_000, 10_000, 100_000, 1_000_000];

export const updateTable = UPDATES_PER_MONTH.map((updates) => ({
  updates,
  fees: updates * UPDATE_FEE,
  dynamoRecord: updates * UPDATE.dynamoRecord,
  dynamoDocument: updates * UPDATE.dynamoDocument,
  firestore: updates * UPDATE.firestore,
  flex: ATLAS_FLEX_USD_PER_MONTH,
}));

/** One month of changes of one field, in US dollars: requests only, and the cluster for Atlas. */
export const updateSeries = [
  {
    name: "Atlas Flex: a cluster that is always on",
    color: COLORS.atlas,
    points: updateTable.map((row) => ({ x: row.updates, y: row.flex })),
  },
  {
    name: "StoreKit: one fee for each changed box",
    color: COLORS.field,
    points: updateTable.map((row) => algoPoint(row.updates, row.fees)),
  },
  {
    name: `DynamoDB: the ${size(DOCUMENT_BYTES)} document as one item`,
    color: COLORS.document,
    points: updateTable.map((row) => ({
      x: row.updates,
      y: row.dynamoDocument,
    })),
  },
  {
    name: "Firestore: one document write",
    color: COLORS.firestore,
    points: updateTable.map((row) => ({ x: row.updates, y: row.firestore })),
  },
  {
    name: "DynamoDB: one record as one item",
    color: COLORS.dynamo,
    points: updateTable.map((row) => ({ x: row.updates, y: row.dynamoRecord })),
  },
];

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

/** Box reads in a day on the free plan of Nodely. */
export const NODELY_FREE_READS_PER_DAY =
  NODELY_FREE_UNITS_PER_DAY / NODELY_UNITS_PER_READ;

/** One month of `readsPerDay` reads of a small item or document, in US dollars, without data transfer. */
export const readsMonthUsd = (readsPerDay: number) => ({
  dynamo: readsPerDay * DAYS_PER_MONTH * DYNAMO_USD_PER_READ_UNIT,
  firestore: readsPerDay * DAYS_PER_MONTH * FIRESTORE_USD_PER_READ,
  s3: readsPerDay * DAYS_PER_MONTH * S3_USD_PER_GET,
});

export const READS_AT_FREE_QUOTA = readsMonthUsd(NODELY_FREE_READS_PER_DAY);

// ---------------------------------------------------------------------------
// Keyed storage against raw storage, from the measurement
// ---------------------------------------------------------------------------

/** One row for each measured save, with what one record takes. */
export const layoutTable = MEASURED.rows.map((row) => ({
  ...row,
  name: LAYOUTS[row.layout].name,
  depositPerRecord: row.deposit / row.records,
  feesPerRecord: row.fees / row.records,
  depositPerByte: row.deposit / row.bytes,
}));

/** How many times more a keyed layout takes than the record list, for each measured size. */
export const layoutRatios = MEASURED_RECORDS.map((records) => {
  const list = measured("list", records);
  const field = measured("field", records);
  const record = measured("record", records);
  return {
    records,
    fieldDeposit: field.deposit / list.deposit,
    fieldFees: field.fees / list.fees,
    fieldBoxes: field.boxes / list.boxes,
    recordDeposit: record.deposit / list.deposit,
    recordFees: record.fees / list.fees,
  };
});

/** The ratios of the largest measured save. */
export const LAYOUT_RATIOS = layoutRatios.at(-1)!;

/** The deposit that one record takes, in microAlgos, by the number of records. Measured. */
export const layoutSeries = (["field", "record", "list"] as const).map(
  (layout) => ({
    name: `${LAYOUTS[layout].name}: deposit for one record`,
    color: COLORS[layout],
    points: MEASURED_RECORDS.map((records) => ({
      x: records,
      y: measured(layout, records).deposit / records,
    })),
  }),
);

// ---------------------------------------------------------------------------
// Traditional storage: Amazon RDS and Amazon S3
// ---------------------------------------------------------------------------

/** One month of the smallest RDS instance with the smallest gp3 volume that holds `bytes`, in US dollars. */
export const rdsMonthUsd = (bytes: number) =>
  RDS_USD_PER_HOUR * HOURS_PER_MONTH +
  RDS_USD_PER_GB_MONTH * Math.max(RDS_MIN_STORAGE_GB, Math.ceil(bytes / GB));

export const RDS_USD_PER_MONTH = rdsMonthUsd(0);

export const rdsUsd = (bytes: number, years: number) =>
  rdsMonthUsd(bytes) * MONTHS_PER_YEAR * years;

/** S3 Standard: one PUT of the data as one object, and its storage for `years`, in US dollars. */
export const s3Usd = (bytes: number, years: number) =>
  S3_USD_PER_PUT + S3_USD_PER_GB_MONTH * (bytes / GB) * MONTHS_PER_YEAR * years;

/** The numbers of records of the chart by size. Above the measured ones the costs are computed. */
export const SCALE_RECORDS = [...MEASURED_RECORDS, 10_000, 100_000];

const cost = (layout: Layout, records: number) =>
  MEASURED_RECORDS.includes(records)
    ? measured(layout, records)
    : computed(layout, records);

/** Money out of the account over `LAST_YEAR` years by the number of records, in US dollars. */
export const scaleSeries = [
  {
    name: `RDS ${RDS_INSTANCE}, ${RDS_MIN_STORAGE_GB} GB gp3`,
    color: COLORS.rds,
    points: SCALE_RECORDS.map((x) => ({
      x,
      y: rdsUsd(x * RECORD.bytes, LAST_YEAR),
    })),
  },
  {
    name: "StoreKit, box per field: deposit and fees",
    color: COLORS.field,
    points: SCALE_RECORDS.map((x) => algoPoint(x, outlay(cost("field", x)))),
  },
  {
    name: "StoreKit, record list: deposit and fees",
    color: COLORS.list,
    points: SCALE_RECORDS.map((x) => algoPoint(x, outlay(cost("list", x)))),
  },
  {
    name: "S3 Standard",
    color: COLORS.s3,
    points: SCALE_RECORDS.map((x) => ({
      x,
      y: s3Usd(x * RECORD.bytes, LAST_YEAR),
    })),
  },
];

/** One row for each size: what RDS and S3 bill over `LAST_YEAR` years, and what the layouts take. */
export const traditionalTable = SCALE_RECORDS.map((records) => ({
  records,
  bytes: records * RECORD.bytes,
  isMeasured: MEASURED_RECORDS.includes(records),
  rds: rdsUsd(records * RECORD.bytes, LAST_YEAR),
  s3: s3Usd(records * RECORD.bytes, LAST_YEAR),
  field: outlay(cost("field", records)),
  list: outlay(cost("list", records)),
}));

/** One GB of records in the default layout, computed, next to S3. */
const GB_COST = computed("field", Math.ceil(GB / RECORD.bytes));
export const GB_ROW = {
  deposit: GB_COST.deposit,
  fees: GB_COST.fees,
  s3MonthUsd: S3_USD_PER_GB_MONTH,
  s3Usd: s3Usd(GB, LAST_YEAR),
  dynamoMonthUsd: DYNAMO_USD_PER_GB_MONTH,
};

// ---------------------------------------------------------------------------
// A private network: shorenet
// Source: the job of the network in the lab of Shore Technologies
// (`jobs/chain/shorenet.nomad.hcl` and `jobs/chain/shorenet/` of the
// repository lab.shore-tech.net, which is not public), read 2026-12-20, and
// `storekit.config.ts` of this repository.
// ---------------------------------------------------------------------------

export const SHORENET = {
  /** The name in `storekit.config.ts`, where it is the default network. */
  name: "shorenet-v1",
  genesis: "shorenet-v1",
  image: "algorand/algod:5.0.4-stable",
  /** One allocation with one algod: not a relay, with networking disabled, archival. */
  nodes: 1,
  relays: 0,
  /** Accounts of the genesis that take part in consensus, both on the one node, with 45% of the stake each. */
  onlineAccounts: 2,
  /** What the job reserves for algod, and for the task that serves its metrics. */
  algod: { cpuMhz: 4_000, memoryMb: 3_072 },
  metrics: { cpuMhz: 50, memoryMb: 64 },
  /** The job mounts a volume of its host and reserves no size for it. */
  diskGb: undefined,
  hasIndexer: false,
} as const;

export const SHORENET_RESERVED = {
  cpuMhz: SHORENET.algod.cpuMhz + SHORENET.metrics.cpuMhz,
  memoryMb: SHORENET.algod.memoryMb + SHORENET.metrics.memoryMb,
};

/** A sentence for the caption of a chart whose StoreKit series follow the price of ALGO. */
export const CHART_PRICE_NOTE = `The StoreKit lines are drawn at ${usd(ASSUMED_USD_PER_ALGO)} for 1 ALGO and move with the slider`;

// ---------------------------------------------------------------------------
// Total cost comparison: one workload over a length of time
// ---------------------------------------------------------------------------

export interface Workload {
  records: number;
  changesPerMonth: number;
  readsPerDay: number;
}

export const DEFAULT_WORKLOAD: Workload = {
  records: 1_000,
  changesPerMonth: 1_000,
  readsPerDay: 10_000,
};

/** The values that the sliders of the workload stop at. */
export const WORKLOAD_STOPS = {
  records: [100, 500, 1_000, 5_000, 10_000, 50_000, 100_000],
  changesPerMonth: [0, 100, 1_000, 10_000, 100_000, 1_000_000],
  readsPerDay: [0, 1_000, 10_000, 100_000, 1_000_000],
} as const;

/** The lengths of time that the chart can span, in months. */
export const HORIZON_MONTHS = [1, 3, 6, 12, 24, 36, 60, 120, 240] as const;
export const DEFAULT_HORIZON_MONTHS = 120;
/** The number of points of each line of the chart, evenly spaced up to the length of time. */
export const TOTAL_POINTS = 12;

/**
 * What a node of your own costs in a month, in US dollars: a value that the
 * reader sets. A node that only follows the chain and answers reads is not
 * archival and takes no part in consensus. A node that you run in house has
 * no bill of a provider, so the default is zero. Its machine, its power and
 * its connection cost something, which this page cannot quote.
 */
export const NODE_USD_PER_MONTH_RANGE = { min: 0, max: 100, step: 1 } as const;
export const DEFAULT_NODE_USD_PER_MONTH = 0;

const DAYS_PER_YEAR = 365;
const BOXES_PER_RECORD = RECORD.fields.length;
export const DEFAULT_BOX_READS_PER_DAY =
  DEFAULT_WORKLOAD.readsPerDay * BOXES_PER_RECORD;

export type TotalOption =
  | "dynamo"
  | "firestore"
  | "atlas"
  | "rds"
  | "s3"
  | "storekit";

export const TOTAL_OPTIONS: {
  key: TotalOption;
  name: string;
  color: string;
}[] = [
  { key: "dynamo", name: "DynamoDB", color: "var(--storekit-grass)" },
  { key: "firestore", name: "Firestore", color: "var(--storekit-sky)" },
  { key: "atlas", name: "Atlas Flex", color: "var(--storekit-amber)" },
  { key: "rds", name: "RDS PostgreSQL", color: "var(--sl-color-gray-2)" },
  { key: "s3", name: "S3 Standard", color: "var(--storekit-plum)" },
  { key: "storekit", name: "StoreKit", color: "var(--storekit-red)" },
];

export interface CostBreakdown {
  storage: number;
  writes: number;
  reads: number;
  hosting: number;
  total: number;
  refundableMicroAlgos?: number;
}

const nodelyMonthlyCost = (workload: Workload) => {
  const requestsPerDay = workload.readsPerDay * BOXES_PER_RECORD;
  const bytesPerDay = workload.readsPerDay * RECORD.bytes;
  if (requestsPerDay <= NODELY_FREE_UNITS_PER_DAY && bytesPerDay <= 2 * GB) {
    return 0;
  }
  if (requestsPerDay <= NODELY_BOOST_UNITS_PER_DAY && bytesPerDay <= 4 * GB) {
    return NODELY_BOOST_USD_PER_MONTH;
  }
  return NODELY_UNLIMITED_USD_PER_MONTH;
};

/**
 * Estimated cost to hold `workload` for `years`. Cloud request rates use the
 * named prices above. StoreKit's initial deposit and save fees use the
 * measured-checked field-box formula; later changes cost one protocol fee.
 */
export const estimateCost = (
  option: TotalOption,
  workload: Workload,
  years: number,
  usdPerAlgo: number,
  ownNode = false,
  nodeUsdPerMonth: number = DEFAULT_NODE_USD_PER_MONTH,
): CostBreakdown => {
  const records = Math.max(0, Math.floor(workload.records));
  const updates = Math.max(0, workload.changesPerMonth) * 12 * years;
  const reads = Math.max(0, workload.readsPerDay) * DAYS_PER_YEAR * years;
  const months = 12 * years;
  const bytes = records * RECORD.bytes;
  const gb = bytes / GB;
  let storage = 0;
  let writes = 0;
  let readsUsd = 0;
  let hosting = 0;
  let refundableMicroAlgos: number | undefined;

  switch (option) {
    case "dynamo":
      storage = gb * DYNAMO_USD_PER_GB_MONTH * months;
      writes =
        (records + updates) *
        dynamoWriteUnits(RECORD.bytes) *
        DYNAMO_USD_PER_WRITE_UNIT;
      readsUsd =
        reads *
        Math.max(1, Math.ceil(RECORD.bytes / DYNAMO_BYTES_PER_READ_UNIT)) *
        DYNAMO_USD_PER_READ_UNIT;
      break;
    case "firestore":
      storage = gb * FIRESTORE_USD_PER_GIB_MONTH * months;
      writes = (records + updates) * FIRESTORE_USD_PER_WRITE;
      readsUsd = reads * FIRESTORE_USD_PER_READ;
      break;
    case "atlas":
      hosting = atlasFlexUsd(years);
      break;
    case "rds":
      storage =
        RDS_USD_PER_GB_MONTH *
        Math.max(RDS_MIN_STORAGE_GB, Math.ceil(gb)) *
        months;
      hosting = RDS_USD_PER_HOUR * HOURS_PER_MONTH * months;
      break;
    case "s3":
      storage = gb * S3_USD_PER_GB_MONTH * months;
      writes = (records + updates) * S3_USD_PER_PUT;
      readsUsd = reads * S3_USD_PER_GET;
      break;
    case "storekit": {
      const saved = computed("field", records);
      refundableMicroAlgos = APP_DEPOSIT + saved.deposit;
      storage = microAlgosToUsd(refundableMicroAlgos, usdPerAlgo);
      writes = microAlgosToUsd(saved.fees + updates * UPDATE_FEE, usdPerAlgo);
      if (ownNode) {
        hosting = nodeUsdPerMonth * months;
      } else {
        hosting = nodelyMonthlyCost(workload) * months;
      }
      break;
    }
  }

  return {
    storage,
    writes,
    reads: readsUsd,
    hosting,
    total: storage + writes + readsUsd + hosting,
    refundableMicroAlgos,
  };
};

/** What the reader sets on the page. */
export interface Scenario {
  workload: Workload;
  usdPerAlgo: number;
  /** The length of time of the chart, in months. */
  months: number;
  ownNode: boolean;
  nodeUsdPerMonth: number;
}

export const DEFAULT_SCENARIO: Scenario = {
  workload: DEFAULT_WORKLOAD,
  usdPerAlgo: ASSUMED_USD_PER_ALGO,
  months: DEFAULT_HORIZON_MONTHS,
  ownNode: true,
  nodeUsdPerMonth: DEFAULT_NODE_USD_PER_MONTH,
};

/** The line under the chart: where the hosting cost of StoreKit comes from. */
export const hostingNote = (scenario: Scenario) =>
  scenario.ownNode
    ? `StoreKit hosting cost: a node of your own, at ${usd(scenario.nodeUsdPerMonth)} a month.`
    : "StoreKit hosting cost estimated from the plans of Nodely.";

/** The costs of one option after `months` of a scenario. */
export const scenarioCost = (
  option: TotalOption,
  scenario: Scenario,
  months: number = scenario.months,
  ownNode: boolean = scenario.ownNode,
) =>
  estimateCost(
    option,
    scenario.workload,
    months / MONTHS_PER_YEAR,
    scenario.usdPerAlgo,
    ownNode,
    scenario.nodeUsdPerMonth,
  );

/**
 * The lines of the one chart: the total of each option, in US dollars, at
 * `TOTAL_POINTS` moments up to the length of time. `x` is in months. Only the
 * line of StoreKit follows the price of ALGO and the node.
 */
export const totalSeries = (scenario: Scenario) =>
  TOTAL_OPTIONS.map((option) => ({
    id: option.key,
    name:
      option.key === "storekit"
        ? scenario.ownNode
          ? "StoreKit + own node"
          : "StoreKit + Nodely"
        : option.name,
    color: option.color,
    points: Array.from({ length: TOTAL_POINTS }, (_, index) => {
      const x = (scenario.months * (index + 1)) / TOTAL_POINTS;
      return { x, y: scenarioCost(option.key, scenario, x).total };
    }),
  }));

/** A length of time in months, as text: days below a month, years from two years on. */
export const duration = (months: number) => {
  const trim = (value: number) => String(Math.round(value * 10) / 10);
  if (months < 1) return `${Math.round((months * DAYS_PER_YEAR) / 12)} d`;
  if (months < 24) return `${trim(months)} mo`;
  return `${trim(months / MONTHS_PER_YEAR)} y`;
};

/** A length of time in months, in words. */
export const durationWords = (months: number) => {
  if (months < 12) return months === 1 ? "1 month" : `${months} months`;
  const years = months / MONTHS_PER_YEAR;
  return years === 1 ? "1 year" : `${years} years`;
};
