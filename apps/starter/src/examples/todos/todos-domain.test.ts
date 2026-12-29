import assert from "node:assert/strict";
import test from "node:test";
import {
  batchHandoverTasks,
  countTodoBoxes,
  decideTodoTask,
  filterTodoTasks,
  initialTodoTasks,
  withdrawTodoTask,
} from "./todos-domain.ts";

test("countTodoBoxes classifies tasks across four approval boxes", () => {
  const counts = countTodoBoxes(initialTodoTasks, "林知远");
  assert.equal(counts.pending, 2);
  assert.equal(counts.initiated, 2);
  assert.equal(counts.done, 2);
  assert.equal(counts.cc, 3);
});

test("decideTodoTask moves a pending task to done after approval", () => {
  const updated = decideTodoTask(
    initialTodoTasks,
    "TD-202601",
    "approved",
    "核对无误，同意。",
    "林知远",
    "2026-12-20T10:00:00Z",
  );
  const counts = countTodoBoxes(updated, "林知远");
  assert.equal(counts.pending, 1);
  assert.equal(counts.done, 3);
  const doneList = filterTodoTasks(updated, {
    box: "done",
    currentUser: "林知远",
    search: "TD-202601",
    from: "",
    to: "",
  });
  assert.equal(doneList.length, 1);
  assert.equal(doneList[0]?.status, "approved");
});

test("batchHandoverTasks reassigns selected pending tasks only", () => {
  const updated = batchHandoverTasks(
    initialTodoTasks,
    ["TD-202601", "TD-202604"],
    "周予安",
    "林知远",
    "2026-12-20T10:05:00Z",
  );
  const moved = updated.find((t) => t.id === "TD-202601");
  const alreadyDone = updated.find((t) => t.id === "TD-202604");
  assert.equal(moved?.assignee, "周予安");
  assert.equal(alreadyDone?.assignee, "林知远");
});

test("withdrawTodoTask marks initiated pending task as withdrawn", () => {
  const updated = withdrawTodoTask(initialTodoTasks, "TD-202603", "2026-12-20T10:10:00Z");
  const target = updated.find((t) => t.id === "TD-202603");
  assert.equal(target?.status, "withdrawn");
});
