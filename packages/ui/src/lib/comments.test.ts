import assert from "node:assert/strict";
import test from "node:test";
import { extractMentions, splitCommentSegments, validateCommentInput } from "./comments.ts";

test("extractMentions extracts deduplicated mentions in order", () => {
  assert.deepEqual(extractMentions("请 @林知远 和 @陈一诺 复核，抄送 @林知远"), [
    "林知远",
    "陈一诺",
  ]);
  assert.deepEqual(extractMentions("普通评论无提及"), []);
});

test("splitCommentSegments preserves text and highlights mentions", () => {
  assert.deepEqual(splitCommentSegments("已核对 @周予安 请确认"), [
    { type: "text", value: "已核对 " },
    { type: "mention", value: "@周予安" },
    { type: "text", value: " 请确认" },
  ]);
});

test("validateCommentInput rejects empty and overlong input", () => {
  assert.equal(validateCommentInput("   ").ok, false);
  assert.equal(validateCommentInput("a".repeat(501)).ok, false);
  const ok = validateCommentInput("  确认无误  ");
  assert.deepEqual(ok, { ok: true, value: "确认无误" });
});
