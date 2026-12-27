import { expect, test } from "@playwright/test";

test("列表搜索、状态组合与空状态恢复", async ({ page }) => {
  await page.goto("/reviews");
  await expect(page.getByRole("heading", { name: "审核记录", exact: true })).toBeVisible();
  const reviewsText = await page.locator("body").innerText();
  for (const forbidden of [
    "BUSINESS TEMPLATE",
    "RECORD DETAIL",
    "GitHub 默认规范",
    "reviews.detail.sections",
    "从一致的起点开始",
  ]) {
    expect(reviewsText).not.toContain(forbidden);
  }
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
  await page.getByRole("button", { name: "日期范围" }).click();
  await page.getByLabel("开始日期").fill("2026-12-20");
  await page.getByLabel("结束日期").fill("2026-12-20");
  await expect(page.getByRole("row")).toHaveCount(2);
  await page.getByLabel("开始日期").fill("2026-12-21");
  await expect(page.getByRole("region", { name: "审核记录列表" }).getByRole("alert")).toHaveText(
    "开始日期不能晚于结束日期。",
  );
  await page.keyboard.press("Escape");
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
  await page.getByRole("button", { name: "重置数据" }).click();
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
  await page.getByRole("button", { name: "返回列表" }).click();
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

test("URL 覆盖层支持刷新保留与后退关闭，未保存编辑弹窗拦截关闭", async ({ page }) => {
  await page.goto("/reviews");
  await page.getByRole("button", { name: /查看 .*（RV-202601）详情/ }).click();
  await expect(page).toHaveURL(/detail=RV-202601/);
  await page.reload();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("研发协作平台 · 二期交付", { exact: true })).toBeVisible();
  await page.goBack();
  await expect(page).not.toHaveURL(/detail=/);
  await expect(sheet).toHaveCount(0);

  await page.getByRole("button", { name: "编辑 RV-202601", exact: true }).click();
  const editor = page.getByRole("dialog", { name: "编辑审核记录" });
  await editor.getByLabel("客户名称").fill("未保存临时名称");
  await page.keyboard.press("Escape");
  const leaveDialog = page.getByRole("dialog", { name: "放弃未保存的修改？" });
  await expect(leaveDialog).toBeVisible();
  await leaveDialog.getByRole("button", { name: "继续编辑" }).click();
  await expect(editor.getByLabel("客户名称")).toHaveValue("未保存临时名称");
  await page.keyboard.press("Escape");
  await leaveDialog.getByRole("button", { name: "放弃修改" }).click();
  await expect(editor).toHaveCount(0);
  await expect(page.getByRole("button", { name: /查看 .*（RV-202601）详情/ })).toHaveText(
    "星河科技",
  );
});

test("详情抽屉审批扩展支持意见记录与状态更新", async ({ page }) => {
  await page.goto("/reviews");
  await page.getByRole("button", { name: /查看 .*（RV-202601）详情/ }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("heading", { name: "审批进度与操作" })).toBeVisible();
  await sheet.getByLabel(/审批意见/).fill("验收文档已核对");
  await sheet.getByRole("button", { name: "通过", exact: true }).click();
  await expect(sheet.getByText("当前状态：已通过")).toBeVisible();
  await expect(sheet.getByText("验收文档已核对", { exact: true }).first()).toBeVisible();
});

test("扩展中心支持热插拔启停、主题预设切换与窄屏浏览", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/extensions");
  await expect(page.getByRole("heading", { name: "扩展与主题", exact: true })).toBeVisible();
  const extensionsText = await page.locator("body").innerText();
  for (const forbidden of [
    "EXTENSIONS & THEME",
    "借鉴模块化扩展",
    "reviews.detail.sections",
    "SKILL.md",
    "GitHub 默认规范",
  ]) {
    expect(extensionsText).not.toContain(forbidden);
  }

  await page.getByRole("button", { name: "深色", exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await page.getByRole("button", { name: /岩石灰/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme-preset", "slate-neutral");

  await page.getByRole("button", { name: "停用审核审批流区块" }).click();
  await page.getByRole("link", { name: "审核记录" }).click();
  await expect(page).toHaveURL(/\/reviews$/);
  await page.getByRole("button", { name: /查看 .*（RV-202601）详情/ }).click();
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: "审批进度与操作" }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");

  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
  expect(errors).toEqual([]);
});

test("侧栏支持一级/二级展开折叠与左下角收起展开", async ({ page }) => {
  await page.goto("/reviews");
  const sidebar = page.locator("aside");
  await expect(sidebar).not.toContainText("v0.2.0");
  await expect(sidebar).not.toContainText("Asia/Shanghai");
  await expect(sidebar).not.toContainText("合思交付工作台");

  const settingsToggle = sidebar.getByRole("button", { name: "系统设置" });
  await expect(settingsToggle).toHaveAttribute("aria-expanded", "true");
  await expect(sidebar.getByRole("link", { name: "组织架构" })).toBeVisible();
  await expect(sidebar.getByRole("link", { name: "品牌设置" })).toBeVisible();
  await settingsToggle.click();
  await expect(settingsToggle).toHaveAttribute("aria-expanded", "false");
  await expect(sidebar.getByRole("link", { name: "品牌设置" })).toHaveCount(0);
  await settingsToggle.click();
  await expect(sidebar.getByRole("link", { name: "品牌设置" })).toBeVisible();

  await page.getByRole("button", { name: "收起菜单" }).click();
  await expect(sidebar).toHaveAttribute("data-collapsed", "true");
  await expect(page.getByRole("button", { name: "展开菜单" })).toBeVisible();
  await page.getByRole("button", { name: "展开菜单" }).click();
  await expect(sidebar).toHaveAttribute("data-collapsed", "false");
});

test("品牌设置实时更新左上角 Logo、租户名称及浏览器标签页信息", async ({ page }) => {
  await page.goto("/settings/branding");
  await expect(page.getByRole("heading", { name: "品牌设置", exact: true })).toBeVisible();
  await expect(page.locator("aside[data-collapsed]")).toContainText("合思FDE");
  await expect(page).toHaveTitle("合思企业工作台");

  await page.getByLabel(/^租户名称/).fill("星河企业云");
  await page.getByLabel(/浏览器标签页名称/).fill("星河业务后台");
  await page.getByLabel(/浏览器标签页图标/).fill("/branding/hecai-logo-horizontal.jpg");
  await page.getByLabel("启用全局页面水印").check();
  await page.getByRole("button", { name: "保存品牌设置" }).click();

  await expect(page.getByText("品牌设置已保存。")).toBeVisible();
  await expect(page.locator("aside[data-collapsed]")).toContainText("星河企业云");
  await expect(page).toHaveTitle("星河业务后台");
  await expect(page.locator('[data-slot="brand-watermark"]')).toBeAttached();
  await expect(page.locator('head link[rel="icon"]').first()).toHaveAttribute(
    "href",
    "/branding/hecai-logo-horizontal.jpg",
  );

  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: "审核记录" })
    .click();
  await expect(page).toHaveTitle("星河业务后台");

  await page
    .getByRole("navigation", { name: "主导航" })
    .getByRole("link", { name: "品牌设置" })
    .click();
  await page.getByRole("button", { name: "恢复默认" }).click();
  await expect(page.locator("aside[data-collapsed]")).toContainText("合思FDE");
  await expect(page).toHaveTitle("合思企业工作台");
});

test("组织架构支持部门树与批量导入预校验，个人设置支持资料更新与退出登录", async ({ page }) => {
  await page.goto("/settings/org");
  await expect(page.getByRole("heading", { name: "组织架构", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "部门目录" })).toContainText("交付中心");
  await page.getByRole("button", { name: "批量导入" }).click();
  await page
    .getByLabel("CSV 导入内容")
    .fill(
      "姓名,邮箱,联系电话,部门,职位,是否负责人\n宋明远,song.mingyuan@example.com,138-0013-9000,交付一组,实施顾问,是",
    );
  await expect(page.getByText(/可导入 1 行/)).toBeVisible();
  await page.getByRole("button", { name: /导入有效行/ }).click();
  await page.getByRole("textbox", { name: "搜索组织成员" }).fill("宋明远");
  await expect(page.getByRole("row")).toHaveCount(2);

  await page.getByRole("button", { name: "用户菜单" }).click();
  await page.getByRole("menuitem", { name: "个人设置" }).click();
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.getByRole("heading", { name: "个人设置", exact: true })).toBeVisible();
  await page.getByLabel("姓名").fill("林子安");
  await page.getByRole("button", { name: "保存资料" }).click();
  await expect(page.getByRole("button", { name: "用户菜单" })).toContainText("林子安");

  await page.getByRole("tab", { name: "个人 API 密钥" }).click();
  await page.getByRole("button", { name: "创建密钥" }).click();
  await page.getByLabel("密钥名称").fill("测试脚本");
  await page.getByRole("button", { name: "创建", exact: true }).click();
  await expect(page.getByText("密钥已创建")).toBeVisible();
  await page.getByRole("button", { name: "我已保存" }).click();

  await page.getByRole("button", { name: "用户菜单" }).click();
  await page.getByRole("menuitem", { name: "退出登录" }).click();
  await expect(page.getByRole("button", { name: "登录" })).toBeVisible();
  await page.getByLabel("登录密码").fill("demo-password");
  await page.getByRole("button", { name: "登录" }).click();
  await expect(page.getByRole("heading", { name: "个人设置", exact: true })).toBeVisible();
});

test("表格支持每页条数切换与 URL 同步，多条件筛选生效", async ({ page }) => {
  await page.goto("/reviews");
  await page.getByRole("combobox", { name: "每页条数" }).click();
  await page.getByRole("option", { name: "10 条/页" }).click();
  await expect(page).toHaveURL(/pageSize=10/);
  await expect(page.getByRole("row")).toHaveCount(11);
  await page.reload();
  await expect(page.getByRole("row")).toHaveCount(11);

  await page.getByRole("button", { name: "筛选条件" }).click();
  await page.getByRole("button", { name: "添加条件" }).click();
  await page.getByPlaceholder("输入条件值…").fill("星河");
  await page.getByRole("button", { name: "完成", exact: true }).click();
  await expect(page.getByRole("row")).toHaveCount(3);
});

test("审计日志支持筛选与敏感字段脱敏 Diff 详情", async ({ page }) => {
  await page.goto("/settings/audit");
  await expect(page.getByRole("heading", { name: "审计日志", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "查看 AU-20261220-01 详情" }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("字段级变更对比")).toBeVisible();
  await expect(sheet.getByText("webhookSecret")).toBeVisible();
  await expect(sheet.getByText("******").first()).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("combobox", { name: "筛选执行结果" }).click();
  await page.getByRole("option", { name: "拒绝" }).click();
  await expect(page.getByRole("row")).toHaveCount(2);
  await expect(page.getByText("沈嘉宁")).toBeVisible();
});

test("顶栏通知铃铛支持未读已读切换，通知中心支持渠道开关", async ({ page }) => {
  await page.goto("/reviews");
  await expect(page.getByTestId("notification-unread-badge")).toHaveText("3");
  await page.getByRole("button", { name: /消息通知/ }).click();
  await page.getByRole("button", { name: "全部已读" }).click();
  await expect(page.getByTestId("notification-unread-badge")).toHaveCount(0);
  await page.getByRole("link", { name: "通知设置" }).click();
  await expect(page).toHaveURL(/\/settings\/notifications$/);
  await expect(page.getByRole("heading", { name: "通知中心", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "启用钉钉机器人" }).click();
  await expect(page.getByRole("button", { name: "停用钉钉机器人" })).toBeVisible();
  await page.getByRole("tab", { name: "消息模板" }).click();
  await expect(page.getByText("APPROVAL_ASSIGNED")).toBeVisible();
  await page.getByRole("tab", { name: "投递记录" }).click();
  await expect(page.getByText("SMTP 退信：目标邮箱已冻结")).toBeVisible();
});

test("待办中心支持四视图切换、审批办结、委托代理与批量交接", async ({ page }) => {
  await page.goto("/todos");
  await expect(page.getByRole("heading", { name: "待办中心", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: /待我审批/ })).toContainText("2");
  await page.getByRole("button", { name: "处理 TD-202601" }).click();
  const sheet = page.getByRole("dialog");
  await sheet.getByLabel(/审批意见/).fill("会签通过");
  await sheet.getByRole("button", { name: "通过", exact: true }).click();
  await expect(page.getByText("任务 TD-202601 已审批通过。")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tab", { name: /待我审批/ })).toContainText("1");
  await page.getByRole("tab", { name: /已办结/ }).click();
  await expect(page.getByText("TD-202601", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "委托代理" }).click();
  await page.getByRole("button", { name: "保存并启用" }).click();
  await expect(page.getByText(/已启用代理规则/)).toBeVisible();

  await page.getByRole("button", { name: "批量交接" }).click();
  await page.getByRole("button", { name: /确认交接/ }).click();
  await expect(page.getByText(/在途任务交接给/)).toBeVisible();
});

test("审核详情支持评论发布，审核页支持列表看板切换与组件选择器", async ({ page }) => {
  await page.goto("/reviews");
  await page.getByRole("button", { name: /查看 .*（RV-202601）详情/ }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByRole("heading", { name: "协作评论" })).toBeVisible();
  await sheet.getByLabel("发表评论").fill("请 @周予安 复核金额");
  await sheet.getByRole("button", { name: "发送评论" }).click();
  await expect(sheet.getByText("评论已发布。")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "看板", exact: true }).click();
  await expect(page.locator('[data-slot="kanban-board"]')).toBeVisible();
  await page.getByRole("button", { name: "移动 星河科技" }).first().click();
  await page.getByRole("menuitem", { name: "已通过" }).click();
  await expect(page.getByText(/状态已更新为「已通过」/)).toBeVisible();

  await page.goto("/components");
  await page.getByRole("button", { name: "选择关联合同" }).click();
  const picker = page.getByRole("dialog");
  await picker.getByLabel("搜索可选记录").fill("青禾");
  await picker.getByLabel(/选择 CT-2602/).check();
  await picker.getByRole("button", { name: /确认选择/ }).click();
  await expect(page.getByText("已关联 2 条记录")).toBeVisible();
});

test("系统 API 密钥支持创建、启停开关、吊销确认与全局 Toast 提示", async ({ page }) => {
  await page.goto("/settings/api-keys");
  await expect(page.getByRole("heading", { name: "系统 API 密钥", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "创建系统密钥" }).click();
  const createDialog = page.getByRole("dialog");
  await createDialog.getByLabel("密钥名称").fill("ERP 自动对账");
  await createDialog.getByRole("button", { name: "创建", exact: true }).click();
  await expect(createDialog.getByText("密钥已创建")).toBeVisible();
  await createDialog.getByRole("button", { name: "我已保存" }).click();
  await expect(page.getByText("ERP 自动对账", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "吊销 ERP 自动对账" }).click();
  await page.getByRole("button", { name: "确认吊销" }).click();
  await expect(page.getByText("已吊销").first()).toBeVisible();
});

test("组件页支持附件预览弹窗、Toast 与就绪探针接口", async ({ page, request }) => {
  const ready = await request.get("/api/health?mode=ready");
  expect([200, 503]).toContain(ready.status());
  const body = (await ready.json()) as {
    ok: boolean;
    data: { status: string; checks: { env: { ok: boolean } } };
  };
  expect(body.ok).toBe(true);
  expect(body.data.status).toBe(ready.status() === 200 ? "ready" : "degraded");
  expect(typeof body.data.checks.env.ok).toBe("boolean");

  await page.goto("/components");
  await page.getByRole("button", { name: "触发 Toast 提示" }).click();
  await expect(page.getByText("操作已执行")).toBeVisible();

  await page.getByRole("button", { name: "预览 hecai-logo-horizontal.jpg" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("hecai-logo-horizontal.jpg")).toBeVisible();
  await dialog.getByRole("button", { name: "放大" }).click();
  await expect(dialog.getByText("125%")).toBeVisible();
  await page.keyboard.press("Escape");
});

test("初始化向导支持环境检测、纯净模式初始化、隐藏重置按钮与页面锁定", async ({ page }) => {
  await page.goto("/setup");
  await expect(page.getByRole("heading", { name: "系统初始化", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "检测环境状态" }).click();
  await expect(page.getByText(/环境检测通过|环境部分就绪/)).toBeVisible();

  await page.getByLabel("租户名称").fill("云栖科技");
  await page.getByLabel("浏览器标签页名称").fill("云栖企业台");
  await page.getByLabel("根部门名称").fill("云栖总部");
  await page.getByLabel("管理员姓名").fill("林序言");
  await page.getByLabel("管理员邮箱").fill("admin@yunqi.example.com");
  await page.getByLabel("管理员密码").fill("StrongPass!2026");
  await page.getByRole("radio", { name: /纯净模式/ }).check();
  await page.getByRole("button", { name: "完成初始化并进入工作台" }).click();

  await expect(page).toHaveURL(/\/reviews$/);
  await expect(page.locator("aside[data-collapsed]")).toContainText("云栖科技");
  await expect(page).toHaveTitle("云栖企业台");
  await expect(page.getByRole("button", { name: "重置数据" })).toHaveCount(0);

  await page.goto("/setup");
  await expect(page.getByRole("heading", { name: "系统已完成初始化", exact: true })).toBeVisible();
});

test("侧栏分组小标题、三级面包屑与设置中心双栏预览正常", async ({ page }) => {
  await page.goto("/settings/org");
  const sidebar = page.locator("aside");
  await expect(sidebar.getByText("组织与品牌", { exact: true })).toBeVisible();
  await expect(sidebar.getByText("集成与安全", { exact: true })).toBeVisible();
  await expect(sidebar.getByText("平台与规范", { exact: true })).toBeVisible();
  await expect(page.locator("header").first()).toContainText("组织与品牌");

  await page.getByRole("button", { name: "收起菜单" }).click();
  await sidebar.getByRole("button", { name: "系统设置" }).click();
  const flyout = page.getByRole("menu");
  await expect(flyout.getByText("组织与品牌", { exact: true })).toBeVisible();
  await expect(flyout.getByText("集成与安全", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "展开菜单" }).click();

  await page.goto("/components");
  const settingsNav = page.getByRole("navigation", { name: "示例设置目录" }).last();
  await expect(settingsNav).toBeVisible();
  await settingsNav.getByRole("button", { name: "API 密钥" }).click();
  await expect(page.getByText("当前分区：API 密钥")).toBeVisible();
});
