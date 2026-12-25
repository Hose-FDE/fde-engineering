import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_USER_PROFILE,
  parseUserProfile,
  parseUserSession,
  userProfileSchema,
} from "./user-profile.ts";

test("parseUserProfile 校验档案并在异常时回退默认值", () => {
  const custom = {
    name: "陈一诺",
    department: "财务管理",
    title: "财务主管",
    email: "chen.yinuo@example.com",
    phone: "139-0000-1111",
  };
  assert.deepEqual(parseUserProfile(JSON.stringify(custom)), custom);
  assert.deepEqual(parseUserProfile("bad-json"), DEFAULT_USER_PROFILE);
  assert.deepEqual(
    parseUserProfile(JSON.stringify({ ...custom, email: "not-an-email" })),
    DEFAULT_USER_PROFILE,
  );
  assert.equal(userProfileSchema.safeParse({ ...custom, phone: "abc" }).success, false);
});

test("parseUserSession 仅接受布尔值并默认已登录", () => {
  assert.equal(parseUserSession("false"), false);
  assert.equal(parseUserSession("true"), true);
  assert.equal(parseUserSession("invalid"), true);
  assert.equal(parseUserSession('"false"'), true);
});
