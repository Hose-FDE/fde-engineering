type SnapshotValue = string | number | boolean | null | undefined;

/**
 * 对比表单初始快照与当前值，判断是否存在未保存的修改。
 * 忽略对象属性顺序差异，按两份快照键并集逐一严格比对。
 */
export function isDirtySnapshot<T extends Record<string, SnapshotValue>>(
  initial: T,
  current: T,
): boolean {
  const keys = new Set([...Object.keys(initial), ...Object.keys(current)]);
  for (const key of keys) {
    if (!Object.is(initial[key], current[key])) {
      return true;
    }
  }
  return false;
}
