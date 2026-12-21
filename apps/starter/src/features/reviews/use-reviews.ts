"use client";

import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import { moneyToCents, parseReviews } from "./domain";
import type { Review, ReviewInput } from "./domain";
import { initialReviews } from "./fixtures";

const STORAGE_KEY = "fde.demo.reviews.v1";

/** 审核记录演示数据层；接入真实后端时仅需替换此 Hook 的读写实现。 */
export function useReviews() {
  const [records, setRecords] = useStoredValue(STORAGE_KEY, initialReviews, parseReviews);

  const saveReview = (input: ReviewInput, editing?: Review) => {
    const now = new Date().toISOString();
    const { amount, ...fields } = input;
    const record: Review = {
      ...fields,
      amountCents: moneyToCents(amount),
      id: editing ? editing.id : `RV-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      createdAt: editing ? editing.createdAt : now,
      updatedAt: now,
    };
    setRecords((previous) =>
      editing
        ? previous.map((item) => (item.id === record.id ? record : item))
        : [record, ...previous],
    );
    return record;
  };

  const resetReviews = () => setRecords(initialReviews);

  return { records, saveReview, resetReviews };
}
