export type FilterOperator =
  "contains" | "notContains" | "equals" | "notEquals" | "empty" | "notEmpty" | "gt" | "lt";

export type FilterFieldDef = {
  id: string;
  label: string;
  type: "text" | "number" | "select";
  options?: { value: string; label: string }[];
};

export type FilterRule = {
  id: string;
  field: string;
  operator: FilterOperator;
  value: string;
};

export const FILTER_OPERATORS: Record<
  FilterFieldDef["type"],
  { value: FilterOperator; label: string }[]
> = {
  text: [
    { value: "contains", label: "包含" },
    { value: "notContains", label: "不包含" },
    { value: "equals", label: "等于" },
    { value: "notEquals", label: "不等于" },
    { value: "empty", label: "为空" },
    { value: "notEmpty", label: "不为空" },
  ],
  number: [
    { value: "equals", label: "等于" },
    { value: "gt", label: "大于" },
    { value: "lt", label: "小于" },
    { value: "notEquals", label: "不等于" },
  ],
  select: [
    { value: "equals", label: "等于" },
    { value: "notEquals", label: "不等于" },
  ],
};

export function isValueOptionalOperator(operator: FilterOperator): boolean {
  return operator === "empty" || operator === "notEmpty";
}

export function applyFilterRules<T>(
  rows: readonly T[],
  rules: readonly FilterRule[],
  accessor: (row: T, field: string) => string | number | null | undefined,
  logic: "and" | "or" = "and",
): T[] {
  const effectiveRules = rules.filter(
    (rule) => isValueOptionalOperator(rule.operator) || rule.value.trim().length > 0,
  );
  if (effectiveRules.length === 0) return [...rows];

  const matchRule = (row: T, rule: FilterRule): boolean => {
    const raw = accessor(row, rule.field);
    const text = raw === null || raw === undefined ? "" : String(raw);
    const query = rule.value.trim();
    switch (rule.operator) {
      case "empty":
        return text.trim().length === 0;
      case "notEmpty":
        return text.trim().length > 0;
      case "contains":
        return text.toLocaleLowerCase("zh-CN").includes(query.toLocaleLowerCase("zh-CN"));
      case "notContains":
        return !text.toLocaleLowerCase("zh-CN").includes(query.toLocaleLowerCase("zh-CN"));
      case "equals":
        return text.toLocaleLowerCase("zh-CN") === query.toLocaleLowerCase("zh-CN");
      case "notEquals":
        return text.toLocaleLowerCase("zh-CN") !== query.toLocaleLowerCase("zh-CN");
      case "gt": {
        const a = Number(raw);
        const b = Number(query);
        return Number.isFinite(a) && Number.isFinite(b) && a > b;
      }
      case "lt": {
        const a = Number(raw);
        const b = Number(query);
        return Number.isFinite(a) && Number.isFinite(b) && a < b;
      }
      default:
        return true;
    }
  };

  return rows.filter((row) =>
    logic === "and"
      ? effectiveRules.every((rule) => matchRule(row, rule))
      : effectiveRules.some((rule) => matchRule(row, rule)),
  );
}
