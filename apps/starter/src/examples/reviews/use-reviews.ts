"use client";

import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import { useSetup } from "@/core/setup/setup-provider";
import { moneyToCents, parseReviews } from "./domain";
import type { Review, ReviewInput, ReviewStatus } from "./domain";
import { initialReviews } from "./fixtures";

const STORAGE_KEY = "fde.demo.reviews.v1";
const EMPTY_REVIEWS: Review[] = [];

/** 审核记录数据层；clean 模式默认空列表，接入真实后端时替换此 Hook 的读写实现。 */
export function useReviews() {
  const { isDemo } = useSetup();
  const [records, setRecords] = useStoredValue(
    STORAGE_KEY,
    isDemo ? initialReviews : EMPTY_REVIEWS,
    parseReviews,
  );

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

  const updateReviewStatus = (target: Review, status: ReviewStatus, comment?: string) => {
    const now = new Date().toISOString();
    setRecords((previous) =>
      previous.map((item) => {
        if (item.id !== target.id) return item;
        const note = comment ? (item.note ? `${item.note}\n${comment}` : comment) : item.note;
        return { ...item, status, note: note.slice(0, 500), updatedAt: now };
      }),
    );
  };

  const resetReviews = () => setRecords(isDemo ? initialReviews : EMPTY_REVIEWS);

  return { records, saveReview, updateReviewStatus, resetReviews };
}
