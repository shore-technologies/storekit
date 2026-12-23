/** The most transactions that one atomic group holds. */
export const MAX_GROUP_SIZE = 16;

/**
 * Splits the box writes of a save into transaction groups.
 *
 * The first group also holds `head` other transactions (the funding payment
 * and the contract descriptor calls) and the last group also holds `tail`
 * other transactions (the reclaim call). No group holds more than
 * {@link MAX_GROUP_SIZE} transactions. The groups must be sent in order: a
 * later group relies on the funding and the removals of an earlier one.
 *
 * A write may have a weight, the opcodes that it uses: a group buys only so
 * many. No group weighs more than `limit`, but for a group of one write
 * that weighs more than `limit` on its own.
 *
 * @param items - The box writes, in the order to send them.
 * @param head - Transactions that go before the writes of the first group.
 * @param tail - Transactions that go after the writes of the last group.
 * @param weigh - The weight of a write. Without it, a write weighs nothing.
 * @param limit - The most that the writes of one group weigh together.
 * @returns At least one group; a group can be empty when it only holds the
 * `head` or the `tail` transactions.
 */
export function planGroups<T>(
  items: readonly T[],
  head = 0,
  tail = 0,
  weigh: (item: T) => number = () => 0,
  limit = Infinity,
): T[][] {
  if (head < 0 || head >= MAX_GROUP_SIZE || tail < 0 || tail > MAX_GROUP_SIZE) {
    throw new RangeError(
      `A group holds at most ${MAX_GROUP_SIZE} transactions (head ${head}, tail ${tail})`,
    );
  }
  const groups: T[][] = [[]];
  let room = MAX_GROUP_SIZE - head;
  let weight = 0;
  for (const item of items) {
    const itemWeight = weigh(item);
    const group = groups[groups.length - 1];
    if (room === 0 || (group.length > 0 && weight + itemWeight > limit)) {
      groups.push([]);
      room = MAX_GROUP_SIZE;
      weight = 0;
    }
    groups[groups.length - 1].push(item);
    room--;
    weight += itemWeight;
  }
  if (tail > room) groups.push([]);
  return groups;
}
