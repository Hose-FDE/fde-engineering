"use client";

import { useState } from "react";
import type { KeyboardEvent } from "react";
import { CornerDownRight, MessageSquareText, Send, X } from "lucide-react";
import { Button } from "@fde/ui/components/button";
import { DateTimeText } from "@fde/ui/components/date-time-text";
import { Textarea } from "@fde/ui/components/textarea";
import {
  COMMENT_MAX_LENGTH,
  splitCommentSegments,
  validateCommentInput,
} from "@fde/ui/lib/comments";
import type { CommentItem } from "@fde/ui/lib/comments";
import { cn } from "@fde/ui/lib/utils";

export type { CommentItem };

function renderCommentText(content: string) {
  return splitCommentSegments(content).map((segment, index) =>
    segment.type === "mention" ? (
      <span
        key={`${segment.value}-${index}`}
        className="rounded bg-primary/10 px-1 py-0.5 font-medium text-primary"
      >
        {segment.value}
      </span>
    ) : (
      <span key={index}>{segment.value}</span>
    ),
  );
}

/**
 * 业务记录评论讨论区块（纯受控/回调组件，不含后端持久化）。
 * 支持 @提及高亮、回复引用与 Ctrl/Cmd + Enter 快捷发送。
 */
export function CommentThread({
  comments,
  onSubmit,
  currentAuthor = "当前用户",
  mentionSuggestions = [],
  placeholder = "输入评论或说明，支持 @姓名 提及协作者…",
  emptyText = "暂无评论记录，可在此补充核对说明或发起协作讨论。",
  submitLabel = "发送评论",
  disabled = false,
  inputId = "comment-thread-input",
  className,
}: {
  comments: readonly CommentItem[];
  onSubmit: (payload: { content: string; replyTo?: CommentItem }) => void;
  currentAuthor?: string;
  mentionSuggestions?: readonly string[];
  placeholder?: string;
  emptyText?: string;
  submitLabel?: string;
  disabled?: boolean;
  inputId?: string;
  className?: string;
}) {
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);
  const [error, setError] = useState("");

  const handleSend = () => {
    if (disabled) return;
    const result = validateCommentInput(draft);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onSubmit({ content: result.value, replyTo: replyTo ?? undefined });
    setDraft("");
    setReplyTo(null);
    setError("");
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      handleSend();
    }
  };

  const appendMention = (name: string) => {
    const token = `@${name} `;
    setDraft((prev) =>
      prev.endsWith(" ") || prev.length === 0 ? `${prev}${token}` : `${prev} ${token}`,
    );
    setError("");
  };

  return (
    <div data-slot="comment-thread" className={cn("space-y-4", className)}>
      {comments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed bg-muted/20 px-4 py-7 text-center">
          <MessageSquareText className="mb-2 size-5 text-muted-foreground" aria-hidden="true" />
          <p className="text-xs leading-5 text-muted-foreground">{emptyText}</p>
        </div>
      ) : (
        <ul aria-label="评论列表" className="space-y-3">
          {comments.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border bg-card px-3.5 py-3 text-sm transition-colors"
            >
              <div className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
                >
                  {item.author.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-foreground">{item.author}</span>
                      {item.authorRole && (
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                          {item.authorRole}
                        </span>
                      )}
                      <span className="text-[11px] text-muted-foreground">
                        <DateTimeText value={item.createdAt} />
                      </span>
                    </div>
                    {!disabled && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                        aria-label={`回复 ${item.author}`}
                        onClick={() => {
                          setReplyTo(item);
                          if (!draft.includes(`@${item.author}`)) {
                            setDraft((prev) => `@${item.author} ${prev}`);
                          }
                        }}
                      >
                        回复
                      </Button>
                    )}
                  </div>
                  {item.replyToAuthor && (
                    <p className="inline-flex items-center gap-1 rounded bg-muted/70 px-1.5 py-0.5 text-[11px] text-muted-foreground">
                      <CornerDownRight className="size-3" aria-hidden="true" />
                      回复 {item.replyToAuthor}
                    </p>
                  )}
                  <p className="whitespace-pre-wrap break-words text-xs leading-5 text-foreground">
                    {renderCommentText(item.content)}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-2 rounded-xl border bg-muted/30 p-3">
        {replyTo && (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-background px-2.5 py-1.5 text-xs text-muted-foreground">
            <span className="truncate">
              正在回复 <strong className="font-medium text-foreground">{replyTo.author}</strong>：
              {replyTo.content}
            </span>
            <button
              type="button"
              aria-label="取消回复"
              className="shrink-0 rounded p-0.5 hover:bg-muted hover:text-foreground"
              onClick={() => setReplyTo(null)}
            >
              <X className="size-3.5" />
            </button>
          </div>
        )}
        <Textarea
          id={inputId}
          aria-label="发表评论"
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
            if (error) setError("");
          }}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          maxLength={COMMENT_MAX_LENGTH}
          placeholder={placeholder}
          className="min-h-20 bg-card text-xs"
        />
        {mentionSuggestions.length > 0 && !disabled && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-muted-foreground">快速提及：</span>
            {mentionSuggestions.slice(0, 6).map((name) => (
              <button
                key={name}
                type="button"
                className="rounded-md border bg-background px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                onClick={() => appendMention(name)}
              >
                @{name}
              </button>
            ))}
          </div>
        )}
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-muted-foreground">
            以「{currentAuthor}」身份发送 · {draft.length}/{COMMENT_MAX_LENGTH} · 支持
            Ctrl/Cmd+Enter
          </span>
          <Button type="button" size="sm" disabled={disabled} onClick={handleSend}>
            <Send className="size-3.5" />
            {submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
