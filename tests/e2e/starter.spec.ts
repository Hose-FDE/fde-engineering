import { expect, test } from "@playwright/test";

test("列表搜索、状态组合与空状态恢复", async ({ page }) => {
  await page.goto("/reviews");
  await expect(page.getByRole("heading", { name: "审核记录", exact: true })).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(7);
  await page.getByRole("textbox", { name: "搜索审核记录" }).fill("星河");
  await expect(page.getByRole("row")).toHaveCount(3);
  await page.getByRole("button", { name: /^待审核/ }).click();
  await expect(page.getByRole("row")).toHaveCount(2);
  await page.getByRole("textbox", { name: "搜索审核记录" }).fill("不存在的客户");
  await expect(page.getByText("没有找到匹配记录")).toBeVisible();
  await page.getByRole("button", { name: "清除筛选", exact: true }).click();
  await expect(page.getByRole("row")).toHaveCount(7);
});

test("日期范围包含上海当天，倒置日期给出提示", async ({ page }) => {
  await page.goto("/reviews");
  await expect(page.getByRole("row")).toHaveCount(7);
  await page.getByLabel("开始日期").fill("2026-12-20");
  await page.getByLabel("结束日期").fill("2026-12-20");
  await expect(page.getByRole("row")).toHaveCount(2);
  await page.getByLabel("开始日期").fill("2026-12-21");
  await expect(page.getByRole("region", { name: "审核记录列表" }).getByRole("alert")).toHaveText(
    "开始日期不能晚于结束日期。",
  );
});

test("表格分页、排序、选择与列显隐", async ({ page }) => {
  await page.goto("/reviews");
  await page.getByRole("button", { name: "下一页" }).click();
  await expect(page.getByRole("button", { name: /查看 .*（RV-202607）详情/ })).toBeVisible();
  await page.getByRole("button", { name: "上一页" }).click();
  await page.getByRole("checkbox", { name: "选择本页全部记录" }).check();
  await expect(page.getByText(/已选择 6 条/)).toBeVisible();
  await page.getByRole("button", { name: "审核金额", exact: true }).click();
  await expect(page.getByRole("columnheader").filter({ hasText: "审核金额" })).toHaveAttribute(
    "aria-sort",
    "descending",
  );
  await page.getByRole("button", { name: "审核金额", exact: true }).click();
  await expect(page.getByRole("columnheader").filter({ hasText: "审核金额" })).toHaveAttribute(
    "aria-sort",
    "ascending",
  );
  await expect(page.getByRole("button", { name: /查看 .*（RV-202612）详情/ })).toBeVisible();
  await page.getByRole("button", { name: "显示列" }).click();
  await page.getByRole("menuitemcheckbox", { name: "负责人" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("columnheader", { name: /负责人/ })).toHaveCount(0);
});

test("详情、编辑、刷新持久化和重置", async ({ page }) => {
  await page.goto("/reviews");
  await page.getByRole("button", { name: /查看 .*（RV-202601）详情/ }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("研发协作平台 · 二期交付", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "编辑 RV-202601", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "编辑审核记录" });
  await editor.getByLabel("客户名称").fill("星河科技验收版");
  await editor.getByLabel("金额（元）").fill("1234.56");
  await editor.getByRole("button", { name: "保存记录" }).click();
  await expect(editor).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: /查看 .*（RV-202601）详情/ })).toHaveText(
    "星河科技验收版",
  );
  await expect(page.getByRole("cell", { name: "¥1,234.56", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "重置演示" }).click();
  await page.getByRole("button", { name: "确认重置" }).click();
  await expect(page.getByRole("button", { name: /查看 .*（RV-202601）详情/ })).toHaveText(
    "星河科技",
  );
});

test("新建表单拒绝非法金额，正确保存后可搜索", async ({ page }) => {
  await page.goto("/reviews");
  await page.getByRole("button", { name: "新建记录" }).click();
  const form = page.getByRole("dialog", { name: "新建审核记录" });
  await form.getByLabel("客户名称").fill("测试新客户");
  await form.getByLabel("审核事项").fill("新项目交付验收");
  await form.getByLabel("负责人").fill("张三");
  await form.getByLabel("金额（元）").fill("1.001");
  await form.getByRole("button", { name: "保存记录" }).click();
  await expect(form.getByRole("alert")).toContainText("最多两位小数");
  await form.getByLabel("金额（元）").fill("0.01");
  await form.getByRole("button", { name: "保存记录" }).click();
  await page.reload();
  await page.getByRole("textbox", { name: "搜索审核记录" }).fill("测试新客户");
  await expect(page.getByRole("row")).toHaveCount(2);
  await expect(page.getByRole("cell", { name: "¥0.01", exact: true })).toBeVisible();
});

test("列宽支持键盘、拖动与刷新；密度保存", async ({ page }) => {
  await page.goto("/reviews");
  const resize = page.getByRole("separator", { name: "调整客户 / 审核事项列宽" });
  const original = Number(await resize.getAttribute("aria-valuenow"));
  await resize.focus();
  await page.keyboard.press("ArrowRight");
  await expect(resize).toHaveAttribute("aria-valuenow", String(original + 16));
  await page.reload();
  await expect(resize).toHaveAttribute("aria-valuenow", String(original + 16));
  const box = await resize.boundingBox();
  expect(box).not.toBeNull();
  if (!box) throw new Error("列宽手柄不可见");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect(resize).toHaveAttribute("aria-valuenow", String(original + 56));
  await page.getByRole("combobox", { name: "表格密度" }).click();
  await page.getByRole("option", { name: "紧凑密度" }).click();
  await page.reload();
  await expect(page.getByRole("region", { name: "审核记录列表" })).toHaveAttribute(
    "data-density",
    "compact",
  );
  await page.getByRole("button", { name: "重置列宽" }).click();
  await expect(resize).toHaveAttribute("aria-valuenow", String(original));
});

test("加载、失败和无权限预览可返回数据", async ({ page }) => {
  await page.goto("/reviews");
  await page.getByRole("combobox", { name: "预览页面状态" }).click();
  await page.getByRole("option", { name: "加载状态" }).click();
  await expect(page.getByText("正在加载记录")).toBeAttached();
  await page.getByRole("combobox", { name: "预览页面状态" }).click();
  await page.getByRole("option", { name: "失败状态" }).click();
  await expect(page.getByText("记录加载失败")).toBeVisible();
  await page.getByRole("button", { name: "重新加载" }).click();
  await expect(page.getByRole("row")).toHaveCount(7);
  await page.getByRole("combobox", { name: "预览页面状态" }).click();
  await page.getByRole("option", { name: "无权限状态" }).click();
  await expect(page.getByText("暂无查看权限")).toBeVisible();
  await page.getByRole("button", { name: "返回演示列表" }).click();
  await expect(page.getByRole("row")).toHaveCount(7);
});

test("分组搜索支持键盘选择和焦点返回", async ({ page }) => {
  await page.goto("/components");
  const trigger = page.getByRole("button", { name: "负责人", exact: true });
  await trigger.click();
  const search = page.getByRole("combobox", { name: "搜索负责人" });
  await expect(page.getByText("交付一组", { exact: true })).toBeVisible();
  await search.fill("zhou");
  await expect(page.getByRole("option")).toHaveCount(1);
  await search.press("Enter");
  await expect(trigger).toHaveText("周予安");
  await expect(trigger).toBeFocused();
});

test("浏览器存储失败保留输入并明确报错", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("Blocked", "QuotaExceededError");
    };
  });
  await page.goto("/reviews");
  await page.getByRole("button", { name: "编辑 RV-202601", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "编辑审核记录" });
  await editor.getByLabel("客户名称").fill("待保存的客户名称");
  await editor.getByRole("button", { name: "保存记录" }).click();
  await expect(editor.getByRole("alert")).toContainText("保存失败");
  await expect(editor.getByLabel("客户名称")).toHaveValue("待保存的客户名称");
});

test("桌面与移动页面可浏览，无运行错误和整体横向溢出", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/reviews");
  await expect(page.getByRole("button", { name: /查看 .*（RV-202601）详情/ })).toBeVisible();
  await expect
    .poll(() =>
      page
        .getByAltText("合思标识")
        .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
    )
    .toBe(true);
  await page.screenshot({ path: testInfo.outputPath("reviews-desktop.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  await page.screenshot({ path: testInfo.outputPath("reviews-mobile.png"), fullPage: true });
  await page.getByRole("button", { name: "打开导航" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "组件与状态" }).click();
  await expect(page).toHaveURL(/\/components$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "组件与状态", exact: true })).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  await page.getByRole("button", { name: "打开导航" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "工程约定", exact: true }).click();
  await expect(page.getByRole("heading", { name: "工程约定", exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("健康接口成功信封和请求追踪头一致", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toMatchObject({ ok: true, data: { status: "ok", service: "fde-starter" } });
  expect(body.requestId).toBeTruthy();
  expect(response.headers()["x-request-id"]).toBe(body.requestId);
  expect(response.headers()["cache-control"]).toContain("no-store");
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response.headers()["x-frame-options"]).toBe("DENY");
  expect(response.headers()["referrer-policy"]).toBe("strict-origin-when-cross-origin");
});
