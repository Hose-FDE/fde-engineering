import { BlockList, isIP } from "node:net";
import path from "node:path";

/** 默认上传与压缩包安全边界（可按项目覆盖）。 */
export const UPLOAD_LIMITS = {
  maxMultipartBytes: 22 * 1024 * 1024,
  maxUploadFileBytes: 20 * 1024 * 1024,
  maxArchiveEntries: 100,
  maxArchiveEntryBytes: 100 * 1024 * 1024,
  maxArchiveTotalBytes: 250 * 1024 * 1024,
} as const;

const blockedIpv4 = new BlockList();
for (const [subnet, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  blockedIpv4.addSubnet(subnet, prefix, "ipv4");
}

const blockedIpv6 = new BlockList();
for (const [subnet, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["::ffff:0:0", 96],
  ["64:ff9b::", 96],
  ["100::", 64],
  ["2001:db8::", 32],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
] as const) {
  blockedIpv6.addSubnet(subnet, prefix, "ipv6");
}

/** 校验 IP 是否为公网可路由地址（拦截内网、回环、链路本地等 SSRF 目标）。 */
export function isPublicIpAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 4) return !blockedIpv4.check(address, "ipv4");
  if (family === 6) return !blockedIpv6.check(address, "ipv6");
  return false;
}

/**
 * 校验外部附件/回调 URL 是否为 HTTPS、在域名白名单内且非直连私有 IP。
 * 注意：本函数仅做静态 URL 与字面量 IP 预检，不防范域名解析到内网、DNS rebinding
 * 或 3xx 重定向绕过；发起真实出站请求前须配合 `assertResolvedPublicHost` 并禁用自动重定向（或逐跳复验）。
 */
export function assertAllowedExternalUrl(rawUrl: string, allowedSuffixes: readonly string[]): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("Invalid external URL");
  }
  if (parsed.protocol !== "https:") {
    throw new Error("Only HTTPS external URLs are allowed");
  }
  const host = parsed.hostname.toLowerCase();
  if (isIP(host) !== 0 && !isPublicIpAddress(host)) {
    throw new Error(`Blocked non-public IP host: ${host}`);
  }
  const matched = allowedSuffixes.some((suffix) => {
    const clean = suffix.toLowerCase();
    return host === clean || host.endsWith(`.${clean}`);
  });
  if (!matched) {
    throw new Error(`External host is not allowlisted: ${host}`);
  }
  return parsed;
}

export type HostLookupResult = { address: string; family: number };
export type HostLookupFn = (hostname: string) => Promise<HostLookupResult[]>;

/**
 * 解析目标域名并确认全部返回 IP 均为公网可路由地址。
 * 可注入自定义 lookup 以便在单元测试中使用受控 DNS 替身。
 */
export async function assertResolvedPublicHost(
  hostname: string,
  lookup: HostLookupFn,
): Promise<HostLookupResult[]> {
  const results = await lookup(hostname);
  if (results.length === 0) {
    throw new Error(`DNS lookup returned no addresses for host: ${hostname}`);
  }
  for (const entry of results) {
    if (!isPublicIpAddress(entry.address)) {
      throw new Error(`Blocked DNS resolution to non-public IP ${entry.address} for ${hostname}`);
    }
  }
  return results;
}

/** 防护 Zip-Slip 路径穿越、条目超限与压缩炸弹。 */
export function assertSafeArchiveEntry(
  entryName: string,
  stats: {
    entryIndex: number;
    entryBytes: number;
    totalBytesSoFar: number;
  },
  limits: Partial<typeof UPLOAD_LIMITS> = {},
): void {
  const maxEntries = limits.maxArchiveEntries ?? UPLOAD_LIMITS.maxArchiveEntries;
  const maxEntryBytes = limits.maxArchiveEntryBytes ?? UPLOAD_LIMITS.maxArchiveEntryBytes;
  const maxTotalBytes = limits.maxArchiveTotalBytes ?? UPLOAD_LIMITS.maxArchiveTotalBytes;

  if (entryName.includes("\0") || entryName.startsWith("/") || entryName.startsWith("\\")) {
    throw new Error(`Unsafe archive path: ${entryName}`);
  }
  const normalized = path.posix.normalize(entryName.replaceAll("\\", "/"));
  if (normalized === ".." || normalized.startsWith("../") || /^[A-Za-z]:/.test(normalized)) {
    throw new Error(`Archive path traversal detected: ${entryName}`);
  }
  if (stats.entryIndex >= maxEntries) {
    throw new Error(`Archive exceeds max entries (${maxEntries})`);
  }
  if (stats.entryBytes > maxEntryBytes) {
    throw new Error(`Archive entry exceeds max bytes (${maxEntryBytes})`);
  }
  if (stats.totalBytesSoFar + stats.entryBytes > maxTotalBytes) {
    throw new Error(`Archive exceeds max total uncompressed bytes (${maxTotalBytes})`);
  }
}
