"use client";

import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { PageHeader } from "@fde/ui/components/page-header";
import { StatusPill } from "@fde/ui/components/status-pill";
import { AsyncState } from "@fde/ui/components/async-state";
import { DateTimeText } from "@fde/ui/components/date-time-text";
import { Button } from "@fde/ui/components/button";
import { Input } from "@fde/ui/components/input";
import { Label } from "@fde/ui/components/label";
import { ChoiceSelect } from "@fde/ui/components/choice-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@fde/ui/components/tabs";
import { formatAmount } from "@/features/reviews/domain";

const options = [
  { value: "lin", label: "林知远", group: "交付一组", keywords: "lin" },
  { value: "chen", label: "陈一诺", group: "交付一组", keywords: "chen" },
  { value: "zhou", label: "周予安", group: "交付二组", keywords: "zhou" },
  { value: "xu", label: "许清和", group: "交付二组", keywords: "xu" },
];
export function ComponentCatalog() {
  const [owner, setOwner] = useState("");
  const [message, setMessage] = useState("");
  return (
    <>
      <PageHeader
        eyebrow="DESIGN SYSTEM / 02"
        title="组件与状态"
        description="基础控件保持同源，业务区块通过组合形成。交互、状态与视觉语义一起复用。"
      />
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="space-y-6 rounded-xl border bg-white p-6">
          <div>
            <p className="text-[10px] tracking-widest text-primary">01 / FOUNDATION</p>
            <h2 className="mt-2 font-semibold">基础交互</h2>
            <p className="mt-1 text-xs leading-6 text-muted-foreground">
              基础控件来自 shadcn/ui；页面统一从 @fde/ui 引入。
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
          <div className="max-w-md space-y-2">
            <Label htmlFor="catalog-project">项目名称</Label>
            <Input id="catalog-project" placeholder="请输入项目名称" />
            <p className="text-xs text-muted-foreground">
              标签可见，错误提示放在字段附近，不能仅用颜色表达。
            </p>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">负责人 · 支持搜索与分组</p>
            <ChoiceSelect label="负责人" options={options} value={owner} onValueChange={setOwner} />
            <p className="text-xs text-muted-foreground">
              支持方向键、Enter 选择、Escape 关闭与焦点返回。
            </p>
          </div>
          {message && (
            <p role="status" className="flex items-center gap-2 text-sm text-emerald-700">
              <Check className="size-4" />
              {message}
            </p>
          )}
        </section>
        <section className="space-y-6 rounded-xl border bg-white p-6">
          <div>
            <p className="text-[10px] tracking-widest text-primary">02 / SEMANTICS</p>
            <h2 className="mt-2 font-semibold">一致的语义</h2>
            <p className="mt-1 text-xs leading-6 text-muted-foreground">
              状态使用语义色，日期显式指定时区，金额以整数分存储。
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
              <dt className="text-muted-foreground">金额 · 123456 分</dt>
              <dd className="font-medium tabular-nums">{formatAmount(123456)}</dd>
            </div>
            <div className="flex justify-between py-4">
              <dt className="text-muted-foreground">尺寸与密度</dt>
              <dd>舒适 / 紧凑</dd>
            </div>
          </dl>
          <div className="rounded-lg bg-blue-50 p-4 text-xs leading-6 text-blue-900">
            借鉴工作台的选择、列宽、日期交互；借鉴 NocoBase
            的页面区块与语义主题思路。首版采用显式代码组合。
          </div>
        </section>
      </div>
      <section className="rounded-xl border bg-white p-6">
        <p className="text-[10px] tracking-widest text-primary">03 / FEEDBACK</p>
        <h2 className="mt-2 font-semibold">每个页面都应覆盖的状态</h2>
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
    </>
  );
}
