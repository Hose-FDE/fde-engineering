"use client";

import { useState } from "react";
import { CommentThread } from "@fde/ui/components/comment-thread";
import type { CommentItem } from "@fde/ui/components/comment-thread";
import { DetailSection } from "@fde/ui/components/detail-section";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import { useCurrentUser } from "@/core/user/user-provider";
import type { Review } from "./domain";

const STORAGE_KEY = "fde.reviews.comments.v1";

const DEFAULT_COMMENTS_MAP: Record<string, CommentItem[]> = {
  "RV-202601": [
    {
      id: "RVC-101",
      author: "陈一诺",
      authorRole: "实施顾问",
      content: "@林知远 二期接口联调报告已上传，请协助复核验收清单。",
      createdAt: "2026-12-20T03:10:00Z",
    },
  ],
  "RV-202606": [
    {
      id: "RVC-102",
      author: "陈一诺",
      authorRole: "实施顾问",
      content: "@林知远 已补充白鹭医疗巡检清单，请抽空复核接口字段。",
      createdAt: "2026-12-20T07:40:00Z",
    },
  ],
};

function parseCommentsMap(raw: string): Record<string, CommentItem[]> {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return DEFAULT_COMMENTS_MAP;
    }
    return parsed as Record<string, CommentItem[]>;
  } catch {
    return DEFAULT_COMMENTS_MAP;
  }
}

const MENTION_SUGGESTIONS = ["林知远", "陈一诺", "周予安", "许清和", "顾言川"] as const;

/**
 * 可选业务扩展：向审核详情抽屉注入协作评论讨论区。
 */
export function ReviewCommentsExtension({ record }: { record: Review }) {
  const { profile } = useCurrentUser();
  const [commentsMap, setCommentsMap] = useStoredValue(
    STORAGE_KEY,
    DEFAULT_COMMENTS_MAP,
    parseCommentsMap,
  );
  const [feedback, setFeedback] = useState("");
  const comments = commentsMap[record.id] ?? [];

  const handleSubmit = (payload: { content: string; replyTo?: CommentItem }) => {
    const nextItem: CommentItem = {
      id: `RVC-${Date.now()}`,
      author: profile.name,
      authorRole: profile.title,
      content: payload.content,
      createdAt: new Date().toISOString(),
      replyToId: payload.replyTo?.id,
      replyToAuthor: payload.replyTo?.author,
    };
    setCommentsMap((prev) => ({
      ...prev,
      [record.id]: [...(prev[record.id] ?? []), nextItem],
    }));
    setFeedback("评论已发布。");
  };

  return (
    <DetailSection title="协作评论" description="记录核对说明、问题讨论与 @提及提醒">
      <CommentThread
        comments={comments}
        currentAuthor={profile.name}
        mentionSuggestions={MENTION_SUGGESTIONS}
        inputId={`review-comment-${record.id}`}
        onSubmit={handleSubmit}
      />
      {feedback && (
        <p role="status" className="text-xs text-muted-foreground">
          {feedback}
        </p>
      )}
    </DetailSection>
  );
}
