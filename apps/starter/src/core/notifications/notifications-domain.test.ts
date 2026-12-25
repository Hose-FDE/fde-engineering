import assert from "node:assert/strict";
import test from "node:test";
import {
  countUnread,
  filterNotifications,
  initialNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "./notifications-domain.ts";

test("countUnread and filterNotifications reflect read state", () => {
  assert.equal(countUnread(initialNotifications), 3);
  assert.equal(filterNotifications(initialNotifications, "unread").length, 3);
  assert.equal(
    filterNotifications(initialNotifications, "all").length,
    initialNotifications.length,
  );
});

test("markNotificationRead marks only the specified item read", () => {
  const next = markNotificationRead(initialNotifications, initialNotifications[0]!.id);
  assert.equal(countUnread(next), 2);
  assert.equal(next[0]?.read, true);
  assert.equal(next[1]?.read, false);
});

test("markAllNotificationsRead marks every notification read", () => {
  const next = markAllNotificationsRead(initialNotifications);
  assert.equal(countUnread(next), 0);
  assert.equal(filterNotifications(next, "unread").length, 0);
});
