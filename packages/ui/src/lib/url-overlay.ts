/** 读取 URL search 中的覆盖层参数；空白值视作未打开。 */
export function readOverlayParam(search: string, key: string): string | null {
  const params = new URLSearchParams(search);
  const value = params.get(key);
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * 在保留 pathname、其他 query 参数与 hash 的前提下写入或移除覆盖层参数。
 * 返回适合 history.pushState / replaceState 的相对 URL。
 */
export function writeOverlayParam(currentHref: string, key: string, value: string | null): string {
  const url = new URL(currentHref, "http://localhost");
  if (value === null || value.trim().length === 0) {
    url.searchParams.delete(key);
  } else {
    url.searchParams.set(key, value.trim());
  }
  return `${url.pathname}${url.search}${url.hash}`;
}
