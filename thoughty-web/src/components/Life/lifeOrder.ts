/** The list with the item at `from` moved to `to`; the same list when either is out of it. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return [...items];
  const moved = [...items];
  moved.splice(to, 0, ...moved.splice(from, 1));
  return moved;
}

/**
 * Every id of `all` in its order, after moving one item of `group` (a part of the list shown on its own, such as the
 * areas not archived or the metrics of one sub-area) from `from` to `to` inside that group: the group keeps its places
 * in the whole list, so the items around it stay where they were. The API takes the whole list (ADR 0029).
 */
export function reorderWithin(all: readonly number[], group: readonly number[], from: number, to: number): number[] {
  const members = new Set(group);
  const reordered = moveItem(group, from, to);
  let next = 0;
  return all.map((id) => (members.has(id) ? reordered[next++] ?? id : id));
}
