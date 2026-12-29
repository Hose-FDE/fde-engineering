"use client";

import { useState } from "react";
import {
  Bell,
  Building2,
  Check,
  CheckCheck,
  ClipboardList,
  Clock3,
  Info,
  KeyRound,
  Network,
  Plus,
  ShieldCheck,
} from "lucide-react";
import {
  Cascader,
  FilterPopover,
  MultiSelect,
  PasswordInput,
} from "@fde/ui/components/advanced-inputs";
import type { CascaderOption, MultiSelectOption } from "@fde/ui/components/advanced-inputs";
import { Alert, AlertDescription, AlertTitle } from "@fde/ui/components/alert";
import { ApprovalActionBar, ApprovalTimeline } from "@fde/ui/components/approval-block";
import type { ApprovalStep } from "@fde/ui/components/approval-block";
import { AsyncState } from "@fde/ui/components/async-state";
import { Button } from "@fde/ui/components/button";
import { ChoiceSelect } from "@fde/ui/components/choice-select";
import { CommentThread } from "@fde/ui/components/comment-thread";
import type { CommentItem } from "@fde/ui/components/comment-thread";
import { ConfirmDialog } from "@fde/ui/components/confirm-dialog";
import { DataSelector } from "@fde/ui/components/data-selector";
import { DatePicker, DateRangePicker, TimePicker } from "@fde/ui/components/date-picker";
import { DateTimeText } from "@fde/ui/components/date-time-text";
import {
  DescriptionList,
  DetailHighlightCard,
  DetailSection,
} from "@fde/ui/components/detail-section";
import { AttachmentList, FileDropzone } from "@fde/ui/components/file-dropzone";
import type { AttachmentRecord } from "@fde/ui/components/file-dropzone";
import { FilePreviewDialog } from "@fde/ui/components/file-preview-dialog";
import type { PreviewFileInfo } from "@fde/ui/components/file-preview-dialog";
import { Input } from "@fde/ui/components/input";
import { KanbanBoard } from "@fde/ui/components/kanban-board";
import type { KanbanColumnDef } from "@fde/ui/components/kanban-board";
import { Label } from "@fde/ui/components/label";
import { MetricGrid } from "@fde/ui/components/metric-grid";
import { PageContainer } from "@fde/ui/components/page-container";
import { PageHeader } from "@fde/ui/components/page-header";
import { Progress } from "@fde/ui/components/progress";
import { SettingsShell } from "@fde/ui/components/settings-shell";
import type { SettingsShellSection } from "@fde/ui/components/settings-shell";
import { StatusPill } from "@fde/ui/components/status-pill";
import { Switch } from "@fde/ui/components/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@fde/ui/components/tabs";
import { useToast } from "@fde/ui/components/toast";
import { Tooltip, TooltipContent, TooltipTrigger } from "@fde/ui/components/tooltip";
import type { FilterFieldDef, FilterRule } from "@fde/ui/lib/filter-rules";
import { resolveOfflineAssetUrl } from "@/core/brand/brand-settings";
import { formatAmount } from "@/examples/reviews/domain";

const options = [
  { value: "lin", label: "林知远", group: "交付一组", keywords: "lin" },
  { value: "chen", label: "陈一诺", group: "交付一组", keywords: "chen" },
  { value: "zhou", label: "周予安", group: "交付二组", keywords: "zhou" },
  { value: "xu", label: "许清和", group: "交付二组", keywords: "xu" },
];

const tagOptions: MultiSelectOption[] = [
  { value: "contract", label: "合同审查" },
  { value: "finance", label: "财务核对" },
  { value: "delivery", label: "交付验收" },
  { value: "urgent", label: "加急处理" },
];

const deptCascaderOptions: CascaderOption[] = [
  {
    value: "hq",
    label: "合思总部",
    children: [
      {
        value: "delivery",
        label: "交付中心",
        children: [
          { value: "d1", label: "交付一组" },
          { value: "d2", label: "交付二组" },
        ],
      },
      { value: "finance", label: "财务管理" },
      { value: "rd", label: "产品研发" },
    ],
  },
];

const sampleFilterFields: FilterFieldDef[] = [
  { id: "customer", label: "客户名称", type: "text" },
  { id: "amount", label: "金额", type: "number" },
  {
    id: "status",
    label: "状态",
    type: "select",
    options: [
      { value: "pending", label: "待审核" },
      { value: "approved", label: "已通过" },
    ],
  },
];

const demoMetrics = [
  {
    id: "m1",
    label: "交付任务",
    value: "24",
    detail: "本月累计交付事项",
    icon: ClipboardList,
    tone: "primary" as const,
  },
  {
    id: "m2",
    label: "待复核",
    value: "06",
    detail: "待负责人确认",
    icon: Clock3,
    tone: "warning" as const,
  },
  {
    id: "m3",
    label: "已归档",
    value: "18",
    detail: "已完成验收归档",
    icon: CheckCheck,
    tone: "success" as const,
  },
  {
    id: "m4",
    label: "按期完成率",
    value: "100%",
    detail: "统计周期：本月",
    icon: ShieldCheck,
    tone: "accent" as const,
  },
];

const initialDemoSteps: ApprovalStep[] = [
  {
    id: "demo-1",
    title: "需求确认与提单",
    assignee: "林知远",
    role: "项目经办",
    state: "completed",
    actedAt: "2026-12-19T02:00:00Z",
    comment: "交付范围与验收清单已确认。",
  },
  {
    id: "demo-2",
    title: "交付负责人复核",
    assignee: "周予安",
    role: "复核审批人",
    state: "current",
  },
  {
    id: "demo-3",
    title: "归档结算",
    assignee: "财务接口人",
    role: "终审节点",
    state: "pending",
  },
];

type SelectorSampleItem = {
  id: string;
  name: string;
  customer: string;
  owner: string;
  amountCents: number;
};

const selectorSamples: SelectorSampleItem[] = [
  {
    id: "CT-2601",
    name: "二期平台交付合同",
    customer: "星河科技",
    owner: "林知远",
    amountCents: 18600000,
  },
  {
    id: "CT-2602",
    name: "采购流程集成协议",
    customer: "青禾制造",
    owner: "陈一诺",
    amountCents: 6850000,
  },
  {
    id: "CT-2603",
    name: "费用管理工作台合同",
    customer: "远山集团",
    owner: "周予安",
    amountCents: 12800000,
  },
  {
    id: "CT-2604",
    name: "运单同步服务补充协议",
    customer: "云帆物流",
    owner: "林知远",
    amountCents: 4250000,
  },
  {
    id: "CT-2605",
    name: "校区运营平台采购单",
    customer: "知行教育",
    owner: "许清和",
    amountCents: 9600000,
  },
  {
    id: "CT-2606",
    name: "巡检集成技术服务单",
    customer: "白鹭医疗",
    owner: "陈一诺",
    amountCents: 7350000,
  },
  {
    id: "CT-2607",
    name: "工时报表增强包",
    customer: "星河科技",
    owner: "周予安",
    amountCents: 2800000,
  },
];

type KanbanDemoCard = {
  id: string;
  title: string;
  owner: string;
  stage: "todo" | "doing" | "done";
};

const kanbanDemoColumns: readonly KanbanColumnDef<KanbanDemoCard["stage"]>[] = [
  { id: "todo", title: "待处理", dotClass: "bg-amber-500" },
  { id: "doing", title: "进行中", dotClass: "bg-blue-500" },
  { id: "done", title: "已完成", dotClass: "bg-emerald-500" },
];

const initialKanbanCards: KanbanDemoCard[] = [
  { id: "KB-1", title: "核对客户合同盖章版", owner: "林知远", stage: "todo" },
  { id: "KB-2", title: "联调财务审批回调", owner: "陈一诺", stage: "doing" },
  { id: "KB-3", title: "完成验收清单归档", owner: "周予安", stage: "done" },
];

const initialDemoComments: CommentItem[] = [
  {
    id: "CM-1",
    author: "陈一诺",
    authorRole: "实施顾问",
    content: "@林知远 本期交付字段已完成核对。",
    createdAt: "2026-12-20T03:00:00Z",
  },
];

const settingsPreviewSections: readonly SettingsShellSection[] = [
  {
    id: "org-brand",
    title: "组织与品牌",
    items: [
      { id: "org", label: "组织架构", icon: Network },
      { id: "branding", label: "品牌设置", icon: Building2 },
    ],
  },
  {
    id: "integration-security",
    title: "集成与安全",
    items: [
      { id: "notifications", label: "通知中心", icon: Bell },
      { id: "api-keys", label: "API 密钥", icon: KeyRound },
      { id: "audit", label: "审计日志", icon: ShieldCheck },
    ],
  },
];

export function ComponentCatalog() {
  const { toast } = useToast();
  const [owner, setOwner] = useState("");
  const [settingsPreviewId, setSettingsPreviewId] = useState("org");
  const [switchEnabled, setSwitchEnabled] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<PreviewFileInfo | null>(null);
  const [attachments, setAttachments] = useState<AttachmentRecord[]>([
    {
      id: "att-1",
      name: "hecai-logo-horizontal.jpg",
      sizeBytes: 42800,
      mimeType: "image/jpeg",
      url: "/branding/hecai-logo-horizontal.jpg",
      status: "uploaded",
    },
    {
      id: "att-2",
      name: "二期交付清单.xlsx",
      sizeBytes: 184320,
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      status: "uploading",
      progress: 64,
    },
  ]);
  const [message, setMessage] = useState("");
  const [singleDate, setSingleDate] = useState("2026-12-20");
  const [range, setRange] = useState({ from: "2026-12-14", to: "2026-12-20" });
  const [time, setTime] = useState("09:30");
  const [tags, setTags] = useState<string[]>(["delivery"]);
  const [dept, setDept] = useState("d1");
  const [filterRules, setFilterRules] = useState<FilterRule[]>([]);
  const [demoStatus, setDemoStatus] = useState<"pending" | "approved" | "rejected">("pending");
  const [demoSteps, setDemoSteps] = useState<ApprovalStep[]>(initialDemoSteps);
  const [demoComments, setDemoComments] = useState<CommentItem[]>(initialDemoComments);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [selectedContracts, setSelectedContracts] = useState<SelectorSampleItem[]>([
    selectorSamples[0]!,
  ]);
  const [kanbanCards, setKanbanCards] = useState<KanbanDemoCard[]>(initialKanbanCards);

  return (
    <PageContainer>
      <PageHeader title="组件与状态" description="统一管理基础控件、业务状态反馈与常用业务区块。" />
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="space-y-6 rounded-xl border bg-card p-6 text-card-foreground">
          <div>
            <h2 className="font-semibold">基础交互</h2>
            <p className="mt-1 text-xs leading-6 text-muted-foreground">
              按钮、输入框、密码框与可搜索分组选择器。
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setMessage("主操作已触发。")}>
              <Plus />
              主操作
            </Button>
            <Button variant="outline" onClick={() => setMessage("次要操作已触发。")}>
              次要操作
            </Button>
            <Button variant="ghost" onClick={() => setMessage("轻量操作已触发。")}>
              轻量操作
            </Button>
            <Button disabled>不可用</Button>
          </div>
          <div className="grid max-w-lg gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="catalog-project">项目名称</Label>
              <Input id="catalog-project" placeholder="请输入项目名称" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="catalog-password">访问密钥</Label>
              <PasswordInput id="catalog-password" defaultValue="secret-token" />
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">负责人 · 支持搜索与分组</p>
            <ChoiceSelect label="负责人" options={options} value={owner} onValueChange={setOwner} />
          </div>
          {message && (
            <p
              role="status"
              className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-300"
            >
              <Check className="size-4" />
              {message}
            </p>
          )}
        </section>
        <section className="space-y-6 rounded-xl border bg-card p-6 text-card-foreground">
          <div>
            <h2 className="font-semibold">日期、时间与高级选择</h2>
            <p className="mt-1 text-xs leading-6 text-muted-foreground">
              单日、双月范围、时间、多选标签、级联部门与多条件筛选。
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0 space-y-2">
              <Label>纯日期</Label>
              <DatePicker value={singleDate} onChange={setSingleDate} className="w-full" />
            </div>
            <div className="min-w-0 space-y-2">
              <Label>时间</Label>
              <TimePicker value={time} onChange={setTime} className="w-full" />
            </div>
            <div className="min-w-0 space-y-2 sm:col-span-2">
              <Label>日期范围</Label>
              <DateRangePicker
                from={range.from}
                to={range.to}
                onChange={setRange}
                referenceDate="2026-12-20"
                className="flex h-9 w-full"
              />
            </div>
            <div className="min-w-0 space-y-2">
              <Label>业务标签（多选）</Label>
              <MultiSelect
                options={tagOptions}
                value={tags}
                onValueChange={setTags}
                label="业务标签"
              />
            </div>
            <div className="min-w-0 space-y-2">
              <Label>所属部门（级联）</Label>
              <Cascader
                options={deptCascaderOptions}
                value={dept}
                onValueChange={setDept}
                label="所属部门"
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t pt-4">
            <FilterPopover
              fields={sampleFilterFields}
              rules={filterRules}
              onChange={setFilterRules}
            />
            <span className="text-xs text-muted-foreground">
              已配置 {filterRules.length} 条筛选规则
            </span>
          </div>
        </section>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="space-y-6 rounded-xl border bg-card p-6 text-card-foreground">
          <div>
            <h2 className="font-semibold">状态与格式规范</h2>
            <p className="mt-1 text-xs leading-6 text-muted-foreground">
              状态标签、业务时区时间与金额格式化展示。
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <StatusPill tone="warning">待审核</StatusPill>
            <StatusPill tone="success">已通过</StatusPill>
            <StatusPill tone="error">已退回</StatusPill>
            <StatusPill>草稿</StatusPill>
          </div>
          <dl className="divide-y rounded-lg border px-4 text-sm">
            <div className="flex flex-wrap justify-between gap-2 py-4">
              <dt className="text-muted-foreground">业务时间 · Asia/Shanghai</dt>
              <dd>
                <DateTimeText value="2026-12-20T02:32:00Z" />
              </dd>
            </div>
            <div className="flex justify-between py-4">
              <dt className="text-muted-foreground">审核金额</dt>
              <dd className="font-medium tabular-nums">{formatAmount(123456)}</dd>
            </div>
            <div className="flex justify-between py-4">
              <dt className="text-muted-foreground">显示密度</dt>
              <dd>舒适 / 紧凑</dd>
            </div>
          </dl>
        </section>
        <section className="rounded-xl border bg-card p-6 text-card-foreground">
          <h2 className="font-semibold">页面反馈状态</h2>
          <Tabs defaultValue="empty" className="mt-5">
            <TabsList aria-label="页面反馈状态">
              <TabsTrigger value="empty">空数据</TabsTrigger>
              <TabsTrigger value="loading">加载中</TabsTrigger>
              <TabsTrigger value="error">加载失败</TabsTrigger>
              <TabsTrigger value="forbidden">无权限</TabsTrigger>
            </TabsList>
            {(["empty", "loading", "error", "forbidden"] as const).map((state) => (
              <TabsContent key={state} value={state} className="rounded-lg border">
                <AsyncState state={state} />
              </TabsContent>
            ))}
          </Tabs>
        </section>
      </div>
      <section className="space-y-6 rounded-xl border bg-card p-6 text-card-foreground">
        <div>
          <h2 className="font-semibold">通用业务区块</h2>
          <p className="mt-1 text-xs leading-6 text-muted-foreground">
            指标卡片、详情字段列表与审批进度操作区。
          </p>
        </div>
        <MetricGrid items={demoMetrics} />
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="space-y-4 rounded-xl border bg-background/50 p-5">
            <DetailHighlightCard label="审核金额" value={formatAmount(18600000)} />
            <DetailSection title="详情字段" description="支持单列与双列布局">
              <DescriptionList
                columns={2}
                items={[
                  { id: "c", label: "客户名称", value: "星河科技" },
                  { id: "o", label: "负责人", value: "林知远" },
                  {
                    id: "s",
                    label: "审核事项",
                    value: "研发协作平台 · 二期交付验收",
                    span: "full",
                  },
                ]}
              />
            </DetailSection>
          </div>
          <div className="space-y-4 rounded-xl border bg-background/50 p-5">
            <DetailSection title="审批进度与操作">
              <ApprovalTimeline steps={demoSteps} />
              <ApprovalActionBar
                status={demoStatus}
                commentId="catalog-approval-comment"
                onDecision={(decision, comment) => {
                  const now = new Date().toISOString();
                  setDemoStatus(decision);
                  setDemoSteps((previous) => [
                    previous[0]!,
                    {
                      ...previous[1]!,
                      state: decision === "approved" ? "completed" : "rejected",
                      actedAt: now,
                      comment:
                        comment || (decision === "approved" ? "核对通过。" : "已退回待修改。"),
                    },
                    {
                      ...previous[2]!,
                      state: decision === "approved" ? "completed" : "pending",
                      actedAt: decision === "approved" ? now : undefined,
                    },
                  ]);
                }}
              />
            </DetailSection>
          </div>
        </div>
      </section>
      <section className="space-y-6 rounded-xl border bg-card p-6 text-card-foreground">
        <div>
          <h2 className="font-semibold">协作与多视图区块</h2>
          <p className="mt-1 text-xs leading-6 text-muted-foreground">
            记录评论讨论、关联数据选择器弹窗与支持拖拽/快捷流转的看板视图。
          </p>
        </div>
        <div className="grid gap-6 xl:grid-cols-2">
          <div className="space-y-3 rounded-xl border bg-background/50 p-5">
            <DetailSection title="记录评论区块" description="支持 @提及、回复与快捷键发送">
              <CommentThread
                comments={demoComments}
                currentAuthor="林知远"
                mentionSuggestions={["林知远", "陈一诺", "周予安", "许清和"]}
                inputId="catalog-comment-input"
                onSubmit={({ content, replyTo }) =>
                  setDemoComments((prev) => [
                    ...prev,
                    {
                      id: `CM-${Date.now()}`,
                      author: "林知远",
                      authorRole: "项目负责人",
                      content,
                      createdAt: new Date().toISOString(),
                      replyToId: replyTo?.id,
                      replyToAuthor: replyTo?.author,
                    },
                  ])
                }
              />
            </DetailSection>
          </div>
          <div className="space-y-4 rounded-xl border bg-background/50 p-5">
            <DetailSection title="数据选择器弹窗" description="用于表单中关联已有业务记录">
              <div className="flex flex-wrap items-center gap-2">
                <Button type="button" variant="outline" onClick={() => setSelectorOpen(true)}>
                  选择关联合同
                </Button>
                <span className="text-xs text-muted-foreground">
                  已关联 {selectedContracts.length} 条记录
                </span>
              </div>
              {selectedContracts.length > 0 && (
                <ul className="divide-y rounded-lg border bg-card px-3 text-xs">
                  {selectedContracts.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-2 py-2.5">
                      <span className="font-medium">
                        {item.id} · {item.name}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {item.customer} · {formatAmount(item.amountCents)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <DataSelector
                open={selectorOpen}
                onOpenChange={setSelectorOpen}
                title="选择关联合同"
                description="支持关键字检索、分页浏览与跨页多选。"
                items={selectorSamples}
                selectedIds={selectedContracts.map((item) => item.id)}
                getItemId={(item) => item.id}
                getItemLabel={(item) => `${item.id} ${item.name}`}
                getSearchText={(item) => `${item.id} ${item.name} ${item.customer} ${item.owner}`}
                pageSize={5}
                columns={[
                  {
                    id: "id",
                    header: "编号",
                    cell: (item) => <span className="font-mono text-xs">{item.id}</span>,
                  },
                  {
                    id: "name",
                    header: "合同名称",
                    cell: (item) => <span className="font-medium">{item.name}</span>,
                  },
                  { id: "customer", header: "客户", cell: (item) => item.customer },
                  { id: "owner", header: "负责人", cell: (item) => item.owner },
                  {
                    id: "amount",
                    header: "金额",
                    cell: (item) => (
                      <span className="tabular-nums">{formatAmount(item.amountCents)}</span>
                    ),
                  },
                ]}
                onConfirm={(picked) => setSelectedContracts(picked)}
              />
            </DetailSection>
          </div>
        </div>
        <DetailSection title="看板视图" description="支持拖拽换列与无障碍流转菜单">
          <KanbanBoard
            columns={kanbanDemoColumns}
            items={kanbanCards}
            getItemId={(item) => item.id}
            getItemColumn={(item) => item.stage}
            getItemTitle={(item) => item.title}
            onMoveItem={(item, stage) =>
              setKanbanCards((prev) =>
                prev.map((card) => (card.id === item.id ? { ...card, stage } : card)),
              )
            }
            renderCard={(item) => (
              <div className="space-y-1">
                <p className="text-xs font-semibold">{item.title}</p>
                <p className="text-[11px] text-muted-foreground">
                  {item.id} · {item.owner}
                </p>
              </div>
            )}
          />
        </DetailSection>
      </section>
      <section className="space-y-5 rounded-xl border bg-card p-5 text-card-foreground">
        <div>
          <h2 className="font-semibold">反馈控件与附件管理</h2>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">
            开关、告警条、进度条、全局提示、二次确认、拖拽上传与原件预览弹层。
          </p>
        </div>
        <div className="grid gap-5 xl:grid-cols-2">
          <div className="min-w-0 space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs">
                <Switch checked={switchEnabled} onCheckedChange={setSwitchEnabled} />
                自动校验附件格式（{switchEnabled ? "已开启" : "已关闭"}）
              </label>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      toast({
                        title: "操作已执行",
                        description: "配置将在下次请求时生效。",
                        tone: "success",
                      })
                    }
                  >
                    触发 Toast 提示
                  </Button>
                </TooltipTrigger>
                <TooltipContent>点击弹出全局通知队列</TooltipContent>
              </Tooltip>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => setConfirmOpen(true)}
              >
                打开确认弹窗
              </Button>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>批量处理进度</span>
                <span className="tabular-nums">64%</span>
              </div>
              <Progress value={64} aria-label="批量处理进度" />
            </div>
            <div className="space-y-2">
              <Alert variant="info">
                <Info />
                <AlertTitle>安全提醒</AlertTitle>
                <AlertDescription>
                  外部附件拉取应先经过域名白名单与私有 IP 校验，避免 SSRF 风险。
                </AlertDescription>
              </Alert>
              <Alert variant="warning">
                <ShieldCheck />
                <AlertDescription>系统密钥明文仅展示一次，请妥善保存。</AlertDescription>
              </Alert>
            </div>
          </div>
          <div className="min-w-0 space-y-3">
            <FileDropzone
              acceptExtensions={[".pdf", ".png", ".jpg", ".xlsx"]}
              maxBytes={10 * 1024 * 1024}
              onValidationError={(errors) =>
                toast({ title: "文件未通过校验", description: errors[0], tone: "error" })
              }
              onFilesSelected={(files) => {
                setAttachments((prev) => [
                  ...files.map((file, idx) => ({
                    id: `att-${Date.now()}-${idx}`,
                    name: file.name,
                    sizeBytes: file.size,
                    mimeType: file.type,
                    status: "uploaded" as const,
                  })),
                  ...prev,
                ]);
                toast({ title: `已添加 ${files.length} 个文件`, tone: "success" });
              }}
            />
            <AttachmentList
              items={attachments}
              onPreview={(item) => {
                if (item.url) {
                  setPreviewFile({
                    name: item.name,
                    url: resolveOfflineAssetUrl(item.url),
                    mimeType: item.mimeType,
                    sizeBytes: item.sizeBytes,
                  });
                }
              }}
              onRemove={(item) =>
                setAttachments((prev) => prev.filter((entry) => entry.id !== item.id))
              }
            />
          </div>
        </div>
        <ConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="确认删除该记录？"
          description="删除后无法恢复，请确认相关联单据已解绑。"
          confirmLabel="确认删除"
          variant="destructive"
          onConfirm={() => {
            setConfirmOpen(false);
            toast({ title: "已执行删除确认", tone: "warning" });
          }}
        />
        <FilePreviewDialog
          file={previewFile}
          open={Boolean(previewFile)}
          onOpenChange={(open) => {
            if (!open) setPreviewFile(null);
          }}
        />
      </section>

      <section className="rounded-lg border bg-card p-5 shadow-xs sm:p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold">设置中心布局</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            当系统设置超过 8 项时，主侧栏保留单一入口，进入设置区后使用按语义分组的双栏导航。
          </p>
        </div>
        <div className="rounded-lg border bg-background p-4">
          <SettingsShell
            title="系统设置"
            navLabel="示例设置目录"
            sections={settingsPreviewSections}
            activeId={settingsPreviewId}
            onSelect={(item) => setSettingsPreviewId(item.id)}
          >
            <div className="rounded-md border bg-card p-4 text-xs">
              <div className="font-medium text-foreground">
                当前分区：
                {settingsPreviewSections
                  .flatMap((section) => section.items)
                  .find((item) => item.id === settingsPreviewId)?.label ?? "组织架构"}
              </div>
              <p className="mt-1 text-muted-foreground">
                桌面端固定分组副栏，窄屏自动切换为横向滚动条；不额外占用主侧栏缩进宽度。
              </p>
            </div>
          </SettingsShell>
        </div>
      </section>
    </PageContainer>
  );
}
