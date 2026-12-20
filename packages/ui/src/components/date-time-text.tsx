export function DateTimeText({
  value,
  timeZone = "Asia/Shanghai",
}: {
  value: string;
  timeZone?: string;
}) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return <span>—</span>;
  const label = new Intl.DateTimeFormat("zh-CN", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return (
    <time
      dateTime={date.toISOString()}
      title={`${label} · ${timeZone}`}
      className="whitespace-nowrap tabular-nums"
    >
      {label}
    </time>
  );
}
