export type ListUrlParams = {
  q: string;
  status: string;
  from: string;
  to: string;
  page: number;
  pageSize: number;
  sort: string;
  order: "asc" | "desc" | "";
};

export function readListUrlParams(
  search: string,
  defaults: { status?: string; pageSize?: number } = {},
): ListUrlParams {
  const params = new URLSearchParams(search);
  const defaultStatus = defaults.status ?? "all";
  const defaultPageSize = defaults.pageSize ?? 6;
  const rawPage = Number(params.get("page"));
  const rawSize = Number(params.get("pageSize"));
  const rawOrder = params.get("order");
  return {
    q: params.get("q") ?? "",
    status: params.get("status") || defaultStatus,
    from: params.get("from") ?? "",
    to: params.get("to") ?? "",
    page: Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1,
    pageSize: [6, 10, 20, 50].includes(rawSize) ? rawSize : defaultPageSize,
    sort: params.get("sort") ?? "",
    order: rawOrder === "asc" || rawOrder === "desc" ? rawOrder : "",
  };
}

export function writeListUrlParams(
  currentHref: string,
  patch: Partial<ListUrlParams>,
  defaults: { status?: string; pageSize?: number } = {},
): string {
  const url = new URL(currentHref, "http://localhost");
  const defaultStatus = defaults.status ?? "all";
  const defaultPageSize = defaults.pageSize ?? 6;

  const setOrDelete = (key: string, value: string | undefined) => {
    if (!value) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  };

  if ("q" in patch) setOrDelete("q", patch.q?.trim());
  if ("status" in patch) setOrDelete("status", patch.status === defaultStatus ? "" : patch.status);
  if ("from" in patch) setOrDelete("from", patch.from);
  if ("to" in patch) setOrDelete("to", patch.to);
  if ("page" in patch) setOrDelete("page", patch.page && patch.page > 1 ? String(patch.page) : "");
  if ("pageSize" in patch)
    setOrDelete(
      "pageSize",
      patch.pageSize && patch.pageSize !== defaultPageSize ? String(patch.pageSize) : "",
    );
  if ("sort" in patch) setOrDelete("sort", patch.sort);
  if ("order" in patch) setOrDelete("order", patch.order);

  return `${url.pathname}${url.search}${url.hash}`;
}
