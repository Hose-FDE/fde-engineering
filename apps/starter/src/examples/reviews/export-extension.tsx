"use client";

import { Download } from "lucide-react";
import { Button } from "@fde/ui/components/button";
import { buildReviewsCsv } from "./csv-export";
import type { Review } from "./domain";

export function ReviewCsvExportButton({
  visibleRecords,
  onNotice,
}: {
  visibleRecords: Review[];
  onNotice: (message: string) => void;
}) {
  const handleExport = () => {
    const csv = buildReviewsCsv(visibleRecords);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `reviews-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    onNotice(`已导出当前筛选结果（共 ${visibleRecords.length} 条）为 CSV。`);
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-7 px-2.5 text-xs"
      disabled={visibleRecords.length === 0}
      onClick={handleExport}
    >
      <Download className="size-3.5" />
      导出 CSV
    </Button>
  );
}
