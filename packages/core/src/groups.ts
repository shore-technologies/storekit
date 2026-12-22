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
 * @param items - The box writes, in the order to send them.
 * @param head - Transactions that go before the writes of the first group.
 * @param tail - Transactions that go after the writes of the last group.
 * @returns At least one group; a group can be empty when it only holds the
 * `head` or the `tail` transactions.
 */
export function planGroups<T>(items: readonly T[], head = 0, tail = 0): T[][] {
  if (head < 0 || head >= MAX_GROUP_SIZE || tail < 0 || tail > MAX_GROUP_SIZE) {
    throw new RangeError(
      `A group holds at most ${MAX_GROUP_SIZE} transactions (head ${head}, tail ${tail})`,
    );
  }
  const groups: T[][] = [[]];
  let room = MAX_GROUP_SIZE - head;
  for (const item of items) {
    if (room === 0) {
      groups.push([]);
      room = MAX_GROUP_SIZE;
    }
    groups[groups.length - 1].push(item);
    room--;
  }
  if (tail > room) groups.push([]);
  return groups;
}
