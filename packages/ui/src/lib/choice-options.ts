export type ChoiceOption = {
  value: string;
  label: string;
  group?: string;
  keywords?: string;
};

/** 按组名首次出现顺序归并选项，避免未排序数据产生重复分组标题。 */
export function groupChoiceOptions(options: ChoiceOption[]): ChoiceOption[] {
  const ungrouped: ChoiceOption[] = [];
  const groups = new Map<string, ChoiceOption[]>();
  for (const option of options) {
    if (!option.group) {
      ungrouped.push(option);
      continue;
    }
    const bucket = groups.get(option.group);
    if (bucket) bucket.push(option);
    else groups.set(option.group, [option]);
  }
  return [...ungrouped, ...Array.from(groups.values(), (items) => items).flat()];
}

export function filterChoiceOptions(options: ChoiceOption[], query: string): ChoiceOption[] {
  const normalized = query.trim().toLocaleLowerCase();
  const matched = normalized
    ? options.filter((item) =>
        `${item.label} ${item.group ?? ""} ${item.keywords ?? ""}`
          .toLocaleLowerCase()
          .includes(normalized),
      )
    : options;
  return groupChoiceOptions(matched);
}
