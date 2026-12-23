import type { StoreListLayout } from "./schema/types.js";
import type { BoxReader } from "./state.js";
import {
  EngineBuilder,
  ENGINE_MAX_RECORD,
  encodeIds,
  engineDeposit,
  engineIds,
  engineItems,
  freshEngineDeposit,
  readEngineList,
  type EngineList,
  type EngineOp,
} from "./engine.js";

/**
 * Record lists: the arrays that a schema marks with `x-storekit-list`.
 *
 * Every layout is the list engine of the Crate contract with its own choice
 * of parts, and a box-name prefix of its own:
 *
 * | layout        | prefix | sequence          | slot store |
 * | ------------- | ------ | ----------------- | ---------- |
 * | `superbox`    | `s_`   | the records       | none       |
 * | `packedlist`  | `p_`   | none              | the records |
 * | `orderedlist` | `q_`   | ids of the slots  | the records |
 *
 * - `superbox` keeps the records side by side: the cheapest deposit, and a
 *   record that is inserted or removed shifts the bytes of one page only.
 * - `packedlist` keeps each record in a slot that never moves. The order of
 *   the list is the order of the slot ids, so a record that is removed
 *   leaves a hole and a record in the middle may need its neighbours
 *   rewritten.
 * - `orderedlist` keeps each record in a slot too, and the order in a
 *   sequence of slot ids: a record is inserted, removed or moved without
 *   any other record being rewritten.
 */

/** Box-name prefix of each list layout. */
export const LIST_PREFIX: Record<StoreListLayout, string> = {
  superbox: "s_",
  packedlist: "p_",
  orderedlist: "q_",
};

const LAYOUTS = ["superbox", "packedlist", "orderedlist"] as const;

/** Box-name stem of the list of `path` in `layout`. */
export function listStem(layout: StoreListLayout, path: string): string {
  return `${LIST_PREFIX[layout]}${path}`;
}

/** A record list as the chain has it. */
export interface StoreListSnapshot {
  layout: StoreListLayout;
  list: EngineList;
}

/** One call of a list plan. */
export type ListOp = EngineOp;

/** The calls that bring a list to its target, and the list they leave. */
export interface ListPlan {
  ops: ListOp[];
  /** The list after the calls; `null` when it is deleted. */
  snapshot: StoreListSnapshot | null;
  /** Minimum balance that the boxes of the list lock after the calls. */
  deposit: bigint;
  /**
   * The most that the boxes of the list lock while the calls that do not
   * free run. It is the deposit, or a little more when a record that
   * changes place leaves a page empty on the way.
   */
  peak: bigint;
}

/** What a schema says about a list. */
export interface ListShape {
  recordSize: number;
  recordType: string;
  layout?: StoreListLayout;
}

/** Read the list of `path` in `layout`, or `null` when there is none. */
export async function readList(
  reader: BoxReader,
  appId: bigint,
  path: string,
  layout: StoreListLayout = "superbox",
): Promise<StoreListSnapshot | null> {
  const list = await readEngineList(reader, appId, listStem(layout, path));
  return list ? { layout, list } : null;
}

/** Read the preferred layout, falling back to the other layouts. */
export async function readListAny(
  reader: BoxReader,
  appId: bigint,
  path: string,
  preferred: StoreListLayout,
): Promise<StoreListSnapshot | null> {
  for (const layout of [
    preferred,
    ...LAYOUTS.filter((candidate) => candidate !== preferred),
  ]) {
    const current = await readList(reader, appId, path, layout);
    if (current) return current;
  }
  return null;
}

/** The parts of the engine that a layout uses. */
function partsOf(
  layout: StoreListLayout,
  recordSize: number,
  records: number,
): { itemSize: number; recordSize: number } {
  if (layout === "superbox") return { itemSize: recordSize, recordSize: 0 };
  if (layout === "packedlist") return { itemSize: 0, recordSize };
  // Slot ids of two bytes while they can name every record.
  return { itemSize: records <= 60000 ? 2 : 4, recordSize };
}

/** Size of a record of a list, whatever its layout. */
function recordSizeOf({ layout, list }: StoreListSnapshot): number {
  return layout === "superbox" ? list.itemSize : list.recordSize;
}

/** The shape that a stored list was created with. */
export function listShape(snapshot: StoreListSnapshot): Required<ListShape> {
  return {
    layout: snapshot.layout,
    recordSize: recordSizeOf(snapshot),
    recordType: snapshot.list.recordType,
  };
}

/** Whether a stored list has the parts of its layout. */
function wellFormed({ layout, list }: StoreListSnapshot): boolean {
  if (list.dropping) return false;
  if (layout === "superbox") return list.itemSize > 0 && list.recordSize === 0;
  if (layout === "packedlist") {
    return list.itemSize === 0 && list.recordSize > 0;
  }
  return (list.itemSize === 2 || list.itemSize === 4) && list.recordSize > 0;
}

/** The records of a list, in order. A list that is being dropped has none. */
export function listRecords(snapshot: StoreListSnapshot): Uint8Array[] {
  const { layout, list } = snapshot;
  if (!wellFormed(snapshot)) return [];
  if (layout === "superbox") {
    const bytes = engineItems(list);
    const records: Uint8Array[] = [];
    for (let at = 0; at < bytes.length; at += list.itemSize) {
      records.push(bytes.slice(at, at + list.itemSize));
    }
    return records;
  }
  if (layout === "packedlist") {
    return [...list.slots]
      .sort((a, b) => a[0] - b[0])
      .map(([, record]) => record);
  }
  return engineIds(list).map((id) => {
    const record = list.slots.get(id);
    if (!record) throw new Error(`Slot ${id} of an ordered list is not live`);
    return record;
  });
}

/** Minimum balance that the boxes of a list lock, in microAlgo. */
export function listDeposit(path: string, snapshot: StoreListSnapshot): bigint {
  return engineDeposit(listStem(snapshot.layout, path), snapshot.list);
}

/** Minimum balance of the list of `path` written afresh with `records` records. */
export function freshListMBR(
  path: string,
  records: number,
  shape: ListShape,
): bigint {
  const layout = shape.layout ?? "superbox";
  return freshEngineDeposit(
    listStem(layout, path),
    {
      ...partsOf(layout, shape.recordSize, records),
      recordType: shape.recordType,
    },
    records,
  );
}

const sameBytes = (a: Uint8Array, b: Uint8Array) =>
  a.length === b.length && a.every((byte, i) => byte === b[i]);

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

// --- Diff -------------------------------------------------------------------

/**
 * A stretch where two record lists differ: `remove` records of the current
 * list from index `cur` on become `insert` records of the target from index
 * `target` on. The records between two gaps are the same in both lists.
 */
export interface RecordGap {
  cur: number;
  remove: number;
  target: number;
  insert: number;
}

/**
 * The most records that two lists may differ by for the search to follow
 * every one of them. Its memory grows with the square of this number.
 */
const DIFF_MAX_EDITS = 2_000;

/**
 * The shortest way from `a` to `b` (Myers, "An O(ND) Difference Algorithm"):
 * which of the `n` records of `a` from `start` on go, and which of the `m`
 * records of `b` come. The records that neither goes nor comes are a longest
 * common subsequence. `null` when more than `limit` records differ.
 *
 * The time is the length of the lists times the number of records that
 * differ, so a long list with a few changes is cheap.
 */
function shortestEdit(
  a: readonly number[],
  b: readonly number[],
  start: number,
  n: number,
  m: number,
  limit: number,
): { goes: Uint8Array; comes: Uint8Array } | null {
  const max = Math.min(n + m, limit);
  // furthest[k + max + 1]: how far into `a` a path of the round gets on
  // the diagonal k, where k is the place in `a` less the place in `b`.
  const furthest = new Int32Array(2 * max + 3);
  const at = (k: number) => k + max + 1;
  // The diagonals -d to d of `furthest` after each round d.
  const rounds: Int32Array[] = [];
  let edits = -1;
  for (let d = 0; d <= max && edits < 0; d++) {
    for (let k = -d; k <= d; k += 2) {
      // The path comes from the diagonal above (a record of `b` comes) or
      // from the one below (a record of `a` goes), whichever got further.
      const down =
        k === -d || (k !== d && furthest[at(k - 1)] < furthest[at(k + 1)]);
      let x = down ? furthest[at(k + 1)] : furthest[at(k - 1)] + 1;
      let y = x - k;
      while (x < n && y < m && a[start + x] === b[start + y]) {
        x += 1;
        y += 1;
      }
      furthest[at(k)] = x;
      if (x >= n && y >= m) {
        edits = d;
        break;
      }
    }
    rounds.push(furthest.slice(at(-d), at(d) + 1));
  }
  if (edits < 0) return null;

  // Back from the end, one round at a time.
  const goes = new Uint8Array(n);
  const comes = new Uint8Array(m);
  let x = n;
  let y = m;
  for (let d = edits; d > 0; d--) {
    const before = rounds[d - 1];
    const reach = (k: number) => before[k + d - 1];
    const k = x - y;
    const down = k === -d || (k !== d && reach(k - 1) < reach(k + 1));
    const fromK = down ? k + 1 : k - 1;
    const fromX = reach(fromK);
    const fromY = fromX - fromK;
    if (down) comes[fromY] = 1;
    else goes[fromX] = 1;
    x = fromX;
    y = fromY;
  }
  return { goes, comes };
}

/**
 * Where the records `cur` and `target` differ, in rising order. The records
 * outside the gaps are a longest common subsequence of the two lists; for
 * lists that differ in too many records to follow, the common start and the
 * common end.
 */
export function recordGaps(
  cur: readonly Uint8Array[],
  target: readonly Uint8Array[],
): RecordGap[] {
  // Records as small integers: equal records get equal numbers.
  const numbers = new Map<string, number>();
  const number = (record: Uint8Array) => {
    const key = String.fromCharCode(...record);
    let found = numbers.get(key);
    if (found === undefined) {
      found = numbers.size;
      numbers.set(key, found);
    }
    return found;
  };
  const a = cur.map(number);
  const b = target.map(number);

  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) {
    start += 1;
  }
  let end = 0;
  while (
    end < a.length - start &&
    end < b.length - start &&
    a[a.length - 1 - end] === b[b.length - 1 - end]
  ) {
    end += 1;
  }
  const n = a.length - start - end;
  const m = b.length - start - end;
  if (n === 0 && m === 0) return [];
  const whole = [{ cur: start, remove: n, target: start, insert: m }];
  if (n === 0 || m === 0) return whole;
  const edit = shortestEdit(a, b, start, n, m, DIFF_MAX_EDITS);
  if (!edit) return whole;

  const gaps: RecordGap[] = [];
  let i = 0;
  let j = 0;
  let open: RecordGap | null = null;
  while (i < n || j < m) {
    const goes = i < n && edit.goes[i] === 1;
    const comes = j < m && edit.comes[j] === 1;
    if (!goes && !comes) {
      // The same record in both lists.
      if (open) gaps.push(open);
      open = null;
      i += 1;
      j += 1;
      continue;
    }
    open ??= { cur: start + i, remove: 0, target: start + j, insert: 0 };
    if (goes) {
      open.remove += 1;
      i += 1;
    } else {
      open.insert += 1;
      j += 1;
    }
  }
  if (open) gaps.push(open);
  return gaps;
}

// --- Planning ---------------------------------------------------------------

/** Write the records of a list that was just created. */
function fill(
  builder: EngineBuilder,
  layout: StoreListLayout,
  records: readonly Uint8Array[],
): void {
  const ids = records.map((_, index) => index);
  if (layout === "superbox") builder.insertItems(0, join(records));
  else if (layout === "packedlist") builder.putSlots(ids, records);
  else {
    builder.insertItems(0, encodeIds(ids, builder.idWidth), join(records));
  }
}

/** Dense list: remove what goes, overwrite what changes, insert what comes. */
function editSuperbox(
  builder: EngineBuilder,
  cur: readonly Uint8Array[],
  target: readonly Uint8Array[],
): void {
  const gaps = recordGaps(cur, target);
  // The calls that free go first, from the end so that positions hold.
  let removed = false;
  for (const gap of [...gaps].reverse()) {
    const kept = Math.min(gap.remove, gap.insert);
    if (gap.remove > kept) {
      builder.removeItems(gap.cur + kept, gap.remove - kept);
      removed = true;
    }
  }
  if (removed) builder.mergePages();
  // In rising order every position before a gap is already as the target.
  for (const gap of gaps) {
    const kept = Math.min(gap.remove, gap.insert);
    for (let k = 0; k < kept;) {
      if (sameBytes(cur[gap.cur + k], target[gap.target + k])) {
        k += 1;
        continue;
      }
      let run = k + 1;
      while (
        run < kept &&
        !sameBytes(cur[gap.cur + run], target[gap.target + run])
      ) {
        run += 1;
      }
      builder.setItems(
        gap.target + k,
        join(target.slice(gap.target + k, gap.target + run)),
      );
      k = run;
    }
    if (gap.insert > kept) {
      builder.insertItems(
        gap.target + kept,
        join(target.slice(gap.target + kept, gap.target + gap.insert)),
      );
    }
  }
}

/**
 * Slot list: the order of the list is the order of the slot ids, so the
 * records of a gap need ids between those of its neighbours. Returns
 * `false` when a gap has no room for them, or when the holes outgrow the
 * records: the list is then written afresh.
 */
function editPackedList(
  builder: EngineBuilder,
  target: readonly Uint8Array[],
): boolean {
  const entries = [...builder.list!.slots].sort((a, b) => a[0] - b[0]);
  const cur = entries.map(([, record]) => record);
  const removes: number[] = [];
  const sets: Array<[number, Uint8Array]> = [];
  const inserts: Array<[number, Uint8Array]> = [];
  const taken = new Set<number>();

  for (const gap of recordGaps(cur, target)) {
    const live = entries.slice(gap.cur, gap.cur + gap.remove).map(([id]) => id);
    let chosen = live.slice(0, gap.insert);
    removes.push(...live.slice(gap.insert));
    if (gap.insert > live.length) {
      // Free ids between the neighbours of the gap, the ones after its last
      // record first so that the records of the gap keep their slots.
      const low = gap.cur > 0 ? entries[gap.cur - 1][0] : -1;
      const next = entries[gap.cur + gap.remove]?.[0] ?? Infinity;
      const last = live.length > 0 ? live[live.length - 1] : low;
      const free: number[] = [];
      const collect = (from: number, to: number) => {
        for (
          let id = from;
          id < to && free.length < gap.insert - live.length;
          id++
        ) {
          if (!builder.list!.slots.has(id) && !taken.has(id)) free.push(id);
        }
      };
      collect(last + 1, next);
      collect(low + 1, last);
      if (free.length < gap.insert - live.length) return false;
      for (const id of free) taken.add(id);
      chosen = [...live, ...free].sort((a, b) => a - b);
    }
    const before = new Map(entries.slice(gap.cur, gap.cur + gap.remove));
    chosen.forEach((id, k) => {
      const record = target[gap.target + k];
      const held = before.get(id);
      if (!held) inserts.push([id, record]);
      else if (!sameBytes(held, record)) sets.push([id, record]);
    });
  }

  builder.freeSlots(removes);
  for (const [id, record] of sets) builder.setSlot(id, record);
  inserts.sort((a, b) => a[0] - b[0]);
  builder.putSlots(
    inserts.map(([id]) => id),
    inserts.map(([, record]) => record),
  );

  const ids = [...builder.list!.slots.keys()];
  const holes = ids.reduce((max, id) => Math.max(max, id + 1), 0) - ids.length;
  return !(holes > 64 && holes > ids.length);
}

/**
 * Ordered list: a record that stays keeps its slot, a record that only
 * changed place is moved, a record that changed in place is overwritten,
 * and no other record is touched.
 */
function editOrderedList(
  builder: EngineBuilder,
  target: readonly Uint8Array[],
): void {
  const list = builder.list!;
  const seq = engineIds(list);
  const cur = seq.map((id) => {
    const record = list.slots.get(id);
    if (!record) throw new Error(`Slot ${id} of an ordered list is not live`);
    return record;
  });
  const gaps = recordGaps(cur, target);

  // The records that leave their place, by value: a target record of the
  // same value takes one of them, slot and all.
  const key = (record: Uint8Array) => String.fromCharCode(...record);
  const loose = new Map<string, number[]>();
  for (const gap of gaps) {
    for (let k = 0; k < gap.remove; k++) {
      const found = loose.get(key(cur[gap.cur + k]));
      if (found) found.push(seq[gap.cur + k]);
      else loose.set(key(cur[gap.cur + k]), [seq[gap.cur + k]]);
    }
  }

  // What holds each place of the target: the slot id, or `null` for a new
  // record.
  const cells: Array<number | null> = [];
  const moved = new Set<number>();
  const sets: Array<[number, Uint8Array]> = [];
  let at = 0;
  const keep = (until: number) => {
    while (cells.length < until) cells.push(seq[at++]);
  };
  const claims = gaps.map((gap) => {
    const ids: Array<number | undefined> = [];
    for (let k = 0; k < gap.insert; k++) {
      const id = loose.get(key(target[gap.target + k]))?.shift();
      if (id !== undefined) moved.add(id);
      ids.push(id);
    }
    return ids;
  });
  const removes = new Set<number>();
  gaps.forEach((gap, g) => {
    keep(gap.target);
    // The records of the gap that no target record took stay for the
    // target records that took none, in order; the rest of them go.
    const staying = seq
      .slice(gap.cur, gap.cur + gap.remove)
      .filter((id) => !moved.has(id));
    claims[g].forEach((claimed, k) => {
      if (claimed !== undefined) {
        cells.push(claimed);
        return;
      }
      const id = staying.shift();
      if (id === undefined) {
        cells.push(null);
        return;
      }
      cells.push(id);
      sets.push([id, target[gap.target + k]]);
    });
    for (const id of staying) removes.add(id);
    at = gap.cur + gap.remove;
  });
  keep(target.length);

  // 1. The records that go, from the end, a run at a time.
  let removed = false;
  for (let end = seq.length; end > 0;) {
    if (!removes.has(seq[end - 1])) {
      end -= 1;
      continue;
    }
    let from = end - 1;
    while (from > 0 && removes.has(seq[from - 1])) from -= 1;
    builder.removeItems(from, end - from);
    seq.splice(from, end - from);
    removed = true;
    end = from;
  }
  if (removed) builder.mergePages();

  // 2. The records that change place, each to just after the record that
  // precedes it in the target.
  const order = cells.filter((id): id is number => id !== null);
  order.forEach((id, k) => {
    if (!moved.has(id)) return;
    const from = seq.indexOf(id);
    seq.splice(from, 1);
    const to = k === 0 ? 0 : seq.indexOf(order[k - 1]) + 1;
    seq.splice(to, 0, id);
    builder.moveItem(from, to);
  });

  // 3. The records that change in place.
  for (const [id, record] of sets) builder.setSlot(id, record);

  // 4. The new records, in rising order, a run at a time.
  for (let from = 0; from < cells.length;) {
    if (cells[from] !== null) {
      from += 1;
      continue;
    }
    let end = from + 1;
    while (end < cells.length && cells[end] === null) end += 1;
    const ids = builder.freeIds(end - from);
    builder.insertItems(
      from,
      encodeIds(ids, builder.idWidth),
      join(target.slice(from, end)),
    );
    from = end;
  }
}

/**
 * The calls that bring the list of `path` from `current` to the records
 * `target`, or delete it when `target` is `null`.
 *
 * The calls that free deposit are the first calls of the plan. A list of
 * another layout, of another record size or left half-dropped is deleted and
 * written afresh. So is a list whose edit does not give the target, which
 * would be a fault of the planner; with `strict` that throws instead.
 */
export function planList(
  path: string,
  current: StoreListSnapshot | null,
  target: readonly Uint8Array[] | null,
  shape: ListShape,
  strict = false,
): ListPlan {
  const layout = shape.layout ?? "superbox";
  const stem = listStem(layout, path);
  const ops: ListOp[] = [];
  if (current && current.layout !== layout) {
    const other = new EngineBuilder(
      listStem(current.layout, path),
      current.list,
    );
    other.drop();
    ops.push(...other.ops);
    current = null;
  }
  const done = (builder: EngineBuilder): ListPlan => ({
    ops: [...ops, ...builder.ops],
    snapshot: builder.list ? { layout, list: builder.list } : null,
    deposit: builder.list ? engineDeposit(stem, builder.list) : 0n,
    peak: builder.peak,
  });

  if (target === null) {
    const builder = new EngineBuilder(stem, current?.list ?? null);
    builder.drop();
    return done(builder);
  }
  if (shape.recordSize < 1 || shape.recordSize > ENGINE_MAX_RECORD) {
    throw new RangeError(
      `A list record must be between 1 and ${ENGINE_MAX_RECORD} bytes (got ${shape.recordSize})`,
    );
  }
  for (const record of target) {
    if (record.length !== shape.recordSize) {
      throw new TypeError(
        `A record of "${path}" is ${record.length} bytes; the list holds records of ${shape.recordSize} bytes`,
      );
    }
  }

  const afresh = (): ListPlan => {
    const builder = new EngineBuilder(stem, current?.list ?? null);
    builder.drop();
    const parts = partsOf(layout, shape.recordSize, target.length);
    builder.create(parts.itemSize, parts.recordSize, shape.recordType);
    fill(builder, layout, target);
    return done(builder);
  };
  if (
    !current ||
    !wellFormed(current) ||
    recordSizeOf(current) !== shape.recordSize ||
    current.list.recordType !== shape.recordType
  ) {
    return afresh();
  }

  const builder = new EngineBuilder(stem, current.list);
  try {
    if (layout === "superbox") {
      editSuperbox(builder, listRecords(current), target);
    } else if (layout === "packedlist") {
      if (!editPackedList(builder, target)) return afresh();
    } else {
      editOrderedList(builder, target);
    }
  } catch (error) {
    // Slot ids that outgrew their width: a fresh list has room again.
    if (error instanceof RangeError) return afresh();
    throw error;
  }
  const after = listRecords({ layout, list: builder.list! });
  if (
    after.length !== target.length ||
    after.some((record, index) => !sameBytes(record, target[index]))
  ) {
    if (!strict) return afresh();
    throw new Error(`The plan of the list "${path}" does not give its target`);
  }
  // An edit that touches most of a list can cost more than writing the list
  // again: one call for each record that changes or moves, against a call
  // for hundreds of records. Then the list is written afresh.
  const edited = done(builder);
  if (planFee(edited.ops) <= REWRITE_ABOVE) return edited;
  const rewritten = afresh();
  return planFee(rewritten.ops) * REWRITE_FACTOR < planFee(edited.ops)
    ? rewritten
    : edited;
}

/**
 * Transactions that the calls of a plan cost: one for each call, and one for
 * every 700 opcodes that a call uses beyond its own.
 */
function planFee(ops: readonly ListOp[]): number {
  return ops.reduce(
    (fee, op) => fee + Math.max(1, Math.ceil(op.cost / 700)),
    0,
  );
}

/** An edit of up to this many transactions is not compared with a rewrite. */
const REWRITE_ABOVE = 16;
/**
 * A list is written afresh when that costs less than the edit by this
 * factor. A rewrite sends every record again, and in an ordered list gives
 * the records new slots, so it has to be clearly cheaper.
 */
const REWRITE_FACTOR = 2;
