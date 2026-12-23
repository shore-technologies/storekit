import type { StoreListLayout } from "./schema/types.js";
import type { BoxReader } from "./state.js";
import {
  listDataBoxName,
  listMetaBoxName,
  listMetaMBR,
  listMBR,
  planList as planSuperboxList,
  readList as readSuperboxList,
  splitRecords,
  type ListOp as SuperboxOp,
  type ListPlan as SuperboxPlan,
  type ListSnapshot as SuperboxSnapshot,
} from "./packed.js";
import {
  packedListDeposit,
  planPackedList,
  readPackedList,
  type PackedListMeta,
  type PackedListOp,
  type PackedListSnapshot,
} from "./packedlist.js";
import {
  freshOrderedListMBR,
  orderedListDeposit,
  planOrderedList,
  readOrderedList,
  type OrderedListOp,
  type OrderedListSnapshot,
} from "./orderedlist.js";

export type StoreListSnapshot =
  | ({ layout: "superbox" } & SuperboxSnapshot)
  | ({ layout: "packedlist" } & PackedListSnapshot)
  | ({ layout: "orderedlist" } & OrderedListSnapshot);

type WithBoxNames<T> = T extends unknown
  ? Omit<T, "touched"> & {
      layout: "superbox";
      touched: number[];
      boxNames: Uint8Array[];
    }
  : never;

export type ListOp =
  | WithBoxNames<SuperboxOp>
  | ({ layout: "packedlist" } & PackedListOp)
  | ({ layout: "orderedlist" } & OrderedListOp);

export interface ListPlan {
  ops: ListOp[];
  snapshot: StoreListSnapshot | null;
  deposit: bigint;
}

export function readList(
  reader: BoxReader,
  appId: bigint,
  path: string,
  layout: "packedlist",
): Promise<({ layout: "packedlist" } & PackedListSnapshot) | null>;
export function readList(
  reader: BoxReader,
  appId: bigint,
  path: string,
  layout: "orderedlist",
): Promise<({ layout: "orderedlist" } & OrderedListSnapshot) | null>;
export function readList(
  reader: BoxReader,
  appId: bigint,
  path: string,
  layout?: "superbox",
): Promise<({ layout: "superbox" } & SuperboxSnapshot) | null>;
export function readList(
  reader: BoxReader,
  appId: bigint,
  path: string,
  layout: StoreListLayout,
): Promise<StoreListSnapshot | null>;
export async function readList(
  reader: BoxReader,
  appId: bigint,
  path: string,
  layout: StoreListLayout = "superbox",
): Promise<StoreListSnapshot | null> {
  if (layout === "packedlist") {
    const snapshot = await readPackedList(reader, appId, path);
    return snapshot ? { ...snapshot, layout } : null;
  }
  if (layout === "orderedlist") {
    const snapshot = await readOrderedList(reader, appId, path);
    return snapshot ? { ...snapshot, layout } : null;
  }
  const snapshot = await readSuperboxList(reader, appId, path);
  return snapshot ? { ...snapshot, layout } : null;
}

/** Read the preferred layout, falling back to the other stored layout. */
export async function readListAny(
  reader: BoxReader,
  appId: bigint,
  path: string,
  preferred: StoreListLayout,
): Promise<StoreListSnapshot | null> {
  for (const layout of [
    preferred,
    ...(["superbox", "packedlist", "orderedlist"] as const).filter(
      (candidate) => candidate !== preferred,
    ),
  ]) {
    const current = await readList(reader, appId, path, layout);
    if (current) return current;
  }
  return null;
}

export function listRecords(snapshot: StoreListSnapshot): Uint8Array[] {
  if (snapshot.layout === "packedlist") {
    return snapshot.slots.filter(
      (record): record is Uint8Array => record !== null,
    );
  }
  if (snapshot.layout === "orderedlist") {
    return snapshot.order.map((entry) => entry.record);
  }
  return splitRecords(snapshot.bytes, snapshot.meta.recordSize);
}

export function listDeposit(path: string, snapshot: StoreListSnapshot): bigint {
  if (snapshot.layout === "packedlist") {
    return packedListDeposit(path, snapshot.meta, snapshot.slots);
  }
  return snapshot.layout === "orderedlist"
    ? orderedListDeposit(path, snapshot)
    : listMetaMBR(path, snapshot.meta);
}

export function freshListMBR(
  path: string,
  records: number,
  shape: { recordSize: number; recordType: string; layout: StoreListLayout },
): bigint {
  if (shape.layout === "superbox") {
    return listMBR(path, records, shape.recordSize, shape.recordType);
  }
  if (shape.layout === "orderedlist") {
    return freshOrderedListMBR(path, shape);
  }
  const meta: PackedListMeta = {
    valueSize: shape.recordSize,
    valuesPerBox: Math.floor(2048 / shape.recordSize),
    high: records,
    holes: 0,
    valueSchema: shape.recordType,
    dropping: false,
  };
  return packedListDeposit(path, meta, []);
}

export function planList(
  path: string,
  current: StoreListSnapshot | null,
  target: readonly Uint8Array[] | null,
  shape: { recordSize: number; recordType: string; layout?: StoreListLayout },
): ListPlan {
  const layout = shape.layout ?? "superbox";
  const ops: ListOp[] = [];
  if (current && current.layout !== layout) {
    const removed = planToDelete(path, current);
    ops.push(...removed.ops);
    current = null;
  }

  if (layout === "packedlist") {
    const packed = current?.layout === "packedlist" ? current : null;
    const plan = planPackedList(path, packed, target, shape);
    ops.push(
      ...plan.ops.map((op) => ({ ...op, layout: "packedlist" as const })),
    );
    return {
      ops,
      snapshot: plan.snapshot
        ? { ...plan.snapshot, layout: "packedlist" }
        : null,
      deposit: plan.deposit,
    };
  }

  if (layout === "orderedlist") {
    const ordered = current?.layout === "orderedlist" ? current : null;
    const plan = planOrderedList(path, ordered, target, shape);
    ops.push(
      ...plan.ops.map((op) => ({ ...op, layout: "orderedlist" as const })),
    );
    return {
      ops,
      snapshot: plan.snapshot
        ? { ...plan.snapshot, layout: "orderedlist" }
        : null,
      deposit: plan.deposit,
    };
  }

  const superbox = current?.layout === "superbox" ? current : null;
  const plan: SuperboxPlan = planSuperboxList(
    path,
    superbox ? { meta: superbox.meta, bytes: superbox.bytes } : null,
    target,
    shape,
  );
  ops.push(
    ...plan.ops.map((op) => ({
      ...op,
      layout: "superbox" as const,
      boxNames: [
        listMetaBoxName(path),
        ...op.touched.map((box) => listDataBoxName(path, box)),
      ],
    })),
  );
  const snapshot =
    plan.meta === null
      ? null
      : {
          layout: "superbox" as const,
          meta: plan.meta,
          bytes: join(target ?? []),
        };
  return {
    ops,
    snapshot,
    deposit: snapshot ? listMetaMBR(path, snapshot.meta) : 0n,
  };
}

function planToDelete(path: string, current: StoreListSnapshot): ListPlan {
  if (current.layout === "packedlist") {
    const plan = planPackedList(path, current, null, {
      recordSize: current.meta.valueSize,
      recordType: current.meta.valueSchema,
    });
    return {
      ops: plan.ops.map((op) => ({ ...op, layout: "packedlist" })),
      snapshot: null,
      deposit: 0n,
    };
  }
  if (current.layout === "orderedlist") {
    const plan = planOrderedList(path, current, null, {
      recordSize: current.meta.recordSize,
      recordType: current.meta.recordType,
    });
    return {
      ops: plan.ops.map((op) => ({ ...op, layout: "orderedlist" as const })),
      snapshot: null,
      deposit: 0n,
    };
  }
  const plan = planSuperboxList(path, current, null, {
    recordSize: current.meta.recordSize,
    recordType: current.meta.recordType,
  });
  return {
    ops: plan.ops.map((op) => ({
      ...op,
      layout: "superbox",
      boxNames: [
        listMetaBoxName(path),
        ...op.touched.map((box) => listDataBoxName(path, box)),
      ],
    })),
    snapshot: null,
    deposit: 0n,
  };
}

function join(records: readonly Uint8Array[]): Uint8Array {
  const bytes = new Uint8Array(
    records.reduce((length, record) => length + record.length, 0),
  );
  let at = 0;
  for (const record of records) {
    bytes.set(record, at);
    at += record.length;
  }
  return bytes;
}
