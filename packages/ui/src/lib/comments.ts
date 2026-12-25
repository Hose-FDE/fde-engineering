export type CommentItem = {
  id: string;
  author: string;
  authorRole?: string;
  content: string;
  createdAt: string;
  replyToId?: string;
  replyToAuthor?: string;
};

export const COMMENT_MAX_LENGTH = 500;

/** 从正文中提取 @ 提及对象（去重、保持出现顺序）。 */
export function extractMentions(content: string): string[] {
  const matches = content.match(/@([\u4e00-\u9fa5A-Za-z0-9._-]{1,20})/g);
  if (!matches) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of matches) {
    const name = raw.slice(1);
    if (name && !seen.has(name)) {
      seen.add(name);
      result.push(name);
    }
  }
  return result;
}

/** 将评论正文切分为普通文本与 @ 提及片段，便于安全渲染高亮。 */
export function splitCommentSegments(
  content: string,
): Array<{ type: "text" | "mention"; value: string }> {
  const pattern = /(@[\u4e00-\u9fa5A-Za-z0-9._-]{1,20})/g;
  const parts = content.split(pattern);
  return parts
    .filter((part) => part.length > 0)
    .map((part) => ({
      type: part.startsWith("@") && part.length > 1 ? "mention" : "text",
      value: part,
    }));
}

export function validateCommentInput(
  raw: string,
): { ok: true; value: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: "请输入评论内容" };
  if (trimmed.length > COMMENT_MAX_LENGTH) {
    return { ok: false, error: `评论内容最多 ${COMMENT_MAX_LENGTH} 个字` };
  }
  return { ok: true, value: trimmed };
}
