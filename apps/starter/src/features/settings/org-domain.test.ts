import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDepartmentTree,
  filterOrgMembers,
  getDepartmentPath,
  getDepartmentSubtreeIds,
  initialDepartments,
  initialOrgMembers,
  initialPositions,
  normalizeMemberships,
  validateOrgCsvImport,
  wouldCreateManagerCycle,
} from "./org-domain.ts";

test("部门树构建、路径与子孙集合正确", () => {
  const tree = buildDepartmentTree(initialDepartments);
  assert.equal(tree.length, 1);
  assert.equal(tree[0]?.id, "dept-hq");
  assert.equal(
    getDepartmentPath(initialDepartments, "dept-delivery-1"),
    "合思总部 / 交付中心 / 交付一组",
  );
  const sub = getDepartmentSubtreeIds(initialDepartments, "dept-delivery");
  assert.deepEqual([...sub].sort(), ["dept-delivery", "dept-delivery-1", "dept-delivery-2"]);
});

test("wouldCreateManagerCycle 拦截自我汇报与循环汇报", () => {
  // CT-1001 -> null, CT-1002 -> CT-1001, CT-1004 -> CT-1001, CT-1006 -> CT-1004
  assert.equal(wouldCreateManagerCycle(initialOrgMembers, "CT-1001", "CT-1001"), true);
  assert.equal(wouldCreateManagerCycle(initialOrgMembers, "CT-1001", "CT-1006"), true);
  assert.equal(wouldCreateManagerCycle(initialOrgMembers, "CT-1001", "CT-1003"), false);
  assert.equal(wouldCreateManagerCycle(initialOrgMembers, "CT-1002", null), false);
});

test("filterOrgMembers 支持包含下级部门筛选及主部门归一化", () => {
  const onlyDelivery = filterOrgMembers(initialOrgMembers, initialDepartments, {
    search: "",
    departmentId: "dept-delivery",
    includeChildren: false,
    status: "all",
  });
  assert.deepEqual(
    onlyDelivery.map((m) => m.name),
    ["林知远"],
  );

  const withChildren = filterOrgMembers(initialOrgMembers, initialDepartments, {
    search: "",
    departmentId: "dept-delivery",
    includeChildren: true,
    status: "all",
  });
  assert.equal(withChildren.length, 4);

  const normalized = normalizeMemberships([
    { departmentId: "a", positionId: null, isPrimary: false, isHead: false },
    { departmentId: "b", positionId: null, isPrimary: false, isHead: false },
  ]);
  assert.equal(normalized.filter((m) => m.isPrimary).length, 1);
  assert.equal(normalized[0]?.isPrimary, true);
});

test("validateOrgCsvImport 预校验部门、职位与重复邮箱", () => {
  const csv = [
    "姓名,邮箱,联系电话,部门,职位,是否负责人",
    "宋明远,song@example.com,138-0013-9000,交付一组,实施顾问,是",
    "重名,lin.zhiyuan@example.com,138-0013-9001,不存在部门,实施顾问,否",
  ].join("\n");
  const rows = validateOrgCsvImport(csv, initialDepartments, initialPositions, initialOrgMembers);
  assert.equal(rows.length, 2);
  assert.equal(rows[0]?.error, null);
  assert.equal(rows[0]?.isHead, true);
  assert.match(rows[1]?.error ?? "", /邮箱已存在/);
  assert.match(rows[1]?.error ?? "", /未找到部门/);
});
