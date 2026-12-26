"use client";

import { useMemo, useState } from "react";
import { Pencil, Send } from "lucide-react";
import { Badge } from "@fde/ui/components/badge";
import { Button } from "@fde/ui/components/button";
import { Checkbox } from "@fde/ui/components/checkbox";
import { DataTable } from "@fde/ui/components/data-table";
import type { ColumnDef } from "@fde/ui/components/data-table";
import { DateTimeText } from "@fde/ui/components/date-time-text";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@fde/ui/components/dialog";
import { Input } from "@fde/ui/components/input";
import { Label } from "@fde/ui/components/label";
import { PageContainer } from "@fde/ui/components/page-container";
import { PageHeader } from "@fde/ui/components/page-header";
import { StatusPill } from "@fde/ui/components/status-pill";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@fde/ui/components/tabs";
import { Textarea } from "@fde/ui/components/textarea";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import { useSetup } from "@/core/setup/setup-provider";
import {
  CHANNELS_STORAGE_KEY,
  CHANNEL_LABELS,
  DELIVERY_STATUS_META,
  NOTIFICATION_CATEGORY_META,
  TEMPLATES_STORAGE_KEY,
  initialChannels,
  initialDeliveryLogs,
  initialTemplates,
  parseChannels,
  parseTemplates,
} from "@/core/notifications/notifications-domain";
import type {
  ChannelType,
  NotificationDeliveryLog,
  NotificationTemplate,
} from "@/core/notifications/notifications-domain";

const getDeliveryRowId = (row: NotificationDeliveryLog) => row.id;
const EMPTY_DELIVERY_LOGS: NotificationDeliveryLog[] = [];
const CLEAN_CHANNELS = initialChannels.map((ch) => ({
  ...ch,
  enabled: ch.type === "in_app",
  endpoint: ch.type === "in_app" ? "内建消息中心" : "未配置",
}));

export function NotificationsSettings() {
  const { isDemo } = useSetup();
  const [channels, setChannels] = useStoredValue(
    CHANNELS_STORAGE_KEY,
    isDemo ? initialChannels : CLEAN_CHANNELS,
    parseChannels,
  );
  const [templates, setTemplates] = useStoredValue(
    TEMPLATES_STORAGE_KEY,
    initialTemplates,
    parseTemplates,
  );
  const [editing, setEditing] = useState<NotificationTemplate | null>(null);
  const [draftSubject, setDraftSubject] = useState("");
  const [draftContent, setDraftContent] = useState("");
  const [draftChannels, setDraftChannels] = useState<ChannelType[]>([]);
  const [notice, setNotice] = useState("");

  const toggleChannel = (id: string) => {
    const now = new Date().toISOString();
    setChannels((prev) =>
      prev.map((ch) => (ch.id === id ? { ...ch, enabled: !ch.enabled, updatedAt: now } : ch)),
    );
    setNotice("通知渠道状态已更新。");
  };

  const toggleTemplate = (id: string) => {
    setTemplates((prev) =>
      prev.map((tpl) => (tpl.id === id ? { ...tpl, enabled: !tpl.enabled } : tpl)),
    );
    setNotice("消息模板开关已更新。");
  };

  const openEditor = (tpl: NotificationTemplate) => {
    setEditing(tpl);
    setDraftSubject(tpl.subject);
    setDraftContent(tpl.content);
    setDraftChannels(tpl.channels);
  };

  const saveTemplate = () => {
    if (!editing || !draftSubject.trim() || !draftContent.trim()) return;
    setTemplates((prev) =>
      prev.map((tpl) =>
        tpl.id === editing.id
          ? {
              ...tpl,
              subject: draftSubject.trim(),
              content: draftContent.trim(),
              channels: draftChannels.length > 0 ? draftChannels : ["in_app"],
            }
          : tpl,
      ),
    );
    setEditing(null);
    setNotice(`模板「${editing.name}」已保存。`);
  };

  const deliveryColumns = useMemo<ColumnDef<NotificationDeliveryLog>[]>(
    () => [
      {
        id: "sentAt",
        accessorKey: "sentAt",
        header: "发送时间",
        size: 175,
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            <DateTimeText value={row.original.sentAt} />
          </span>
        ),
      },
      {
        id: "channel",
        accessorKey: "channel",
        header: "渠道",
        size: 100,
        cell: ({ row }) => (
          <Badge variant="secondary" className="font-normal">
            {CHANNEL_LABELS[row.original.channel]}
          </Badge>
        ),
      },
      {
        id: "templateName",
        accessorKey: "templateName",
        header: "消息模板",
        size: 180,
      },
      {
        id: "recipient",
        accessorKey: "recipient",
        header: "接收人",
        size: 180,
        cell: ({ row }) => <span className="text-xs">{row.original.recipient}</span>,
      },
      {
        id: "status",
        accessorKey: "status",
        header: "投递状态",
        size: 110,
        cell: ({ row }) => (
          <StatusPill tone={DELIVERY_STATUS_META[row.original.status].tone}>
            {DELIVERY_STATUS_META[row.original.status].label}
          </StatusPill>
        ),
      },
      {
        id: "errorMessage",
        accessorKey: "errorMessage",
        header: "说明",
        size: 220,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{row.original.errorMessage ?? "—"}</span>
        ),
      },
    ],
    [],
  );

  return (
    <PageContainer>
      <PageHeader title="通知中心" description="统一管理企业通知渠道、消息模板与发送投递记录。" />

      {notice && (
        <p
          role="status"
          className="rounded-lg border bg-card px-4 py-2.5 text-xs text-muted-foreground shadow-xs"
        >
          {notice}
        </p>
      )}

      <Tabs defaultValue="channels" className="space-y-4">
        <TabsList>
          <TabsTrigger value="channels">通知渠道</TabsTrigger>
          <TabsTrigger value="templates">消息模板</TabsTrigger>
          <TabsTrigger value="logs">投递记录</TabsTrigger>
        </TabsList>

        <TabsContent value="channels" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {channels.map((ch) => (
              <div
                key={ch.id}
                className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-5 shadow-xs"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold">{ch.name}</h3>
                      <StatusPill tone={ch.enabled ? "success" : "neutral"}>
                        {ch.enabled ? "已启用" : "已停用"}
                      </StatusPill>
                    </div>
                    <Button
                      type="button"
                      variant={ch.enabled ? "outline" : "default"}
                      size="sm"
                      aria-label={`${ch.enabled ? "停用" : "启用"}${ch.name}`}
                      onClick={() => toggleChannel(ch.id)}
                    >
                      {ch.enabled ? "停用" : "启用"}
                    </Button>
                  </div>
                  <p className="text-xs leading-5 text-muted-foreground">{ch.description}</p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[11px] text-muted-foreground">
                  <span className="truncate font-mono">{ch.endpoint}</span>
                  <span className="shrink-0">
                    更新于 <DateTimeText value={ch.updatedAt} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            {templates.map((tpl) => (
              <div key={tpl.id} className="rounded-xl border bg-card p-5 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold">{tpl.name}</h3>
                      <Badge variant="secondary" className="font-normal text-[11px]">
                        {NOTIFICATION_CATEGORY_META[tpl.category].label}
                      </Badge>
                    </div>
                    <p className="font-mono text-[11px] text-muted-foreground">{tpl.code}</p>
                  </div>
                  <StatusPill tone={tpl.enabled ? "success" : "neutral"}>
                    {tpl.enabled ? "启用中" : "已停用"}
                  </StatusPill>
                </div>
                <div className="mt-3 space-y-1.5 rounded-lg bg-muted/40 p-3 text-xs">
                  <p className="font-medium text-foreground">{tpl.subject}</p>
                  <p className="leading-5 text-muted-foreground">{tpl.content}</p>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Send className="size-3 text-muted-foreground" aria-hidden="true" />
                    {tpl.channels.map((ch) => (
                      <Badge key={ch} variant="outline" className="text-[11px] font-normal">
                        {CHANNEL_LABELS[ch]}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleTemplate(tpl.id)}
                    >
                      {tpl.enabled ? "停用" : "启用"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={`编辑模板 ${tpl.name}`}
                      onClick={() => openEditor(tpl)}
                    >
                      <Pencil className="size-3.5" />
                      编辑
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="logs">
          <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
            <DataTable
              data={isDemo ? initialDeliveryLogs : EMPTY_DELIVERY_LOGS}
              columns={deliveryColumns}
              getRowId={getDeliveryRowId}
              storageKey="fde.ui.notification-delivery-columns.v1"
              pageSize={10}
            />
          </div>
        </TabsContent>
      </Tabs>

      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>编辑消息模板</DialogTitle>
            <DialogDescription>
              {editing ? `${editing.name}（${editing.code}）` : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <div className="space-y-1.5">
              <Label htmlFor="tpl-subject">消息标题</Label>
              <Input
                id="tpl-subject"
                value={draftSubject}
                onChange={(e) => setDraftSubject(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tpl-content">正文模板</Label>
              <Textarea
                id="tpl-content"
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                className="min-h-24 text-xs"
              />
            </div>
            <div className="space-y-2">
              <Label>推送渠道</Label>
              <div className="flex flex-wrap gap-3">
                {(Object.keys(CHANNEL_LABELS) as ChannelType[]).map((ch) => {
                  const checked = draftChannels.includes(ch);
                  return (
                    <label
                      key={ch}
                      className="inline-flex cursor-pointer items-center gap-1.5 text-xs"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => {
                          setDraftChannels((prev) =>
                            prev.includes(ch) ? prev.filter((item) => item !== ch) : [...prev, ch],
                          );
                        }}
                      />
                      {CHANNEL_LABELS[ch]}
                    </label>
                  );
                })}
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(null)}>
              取消
            </Button>
            <Button type="button" size="sm" onClick={saveTemplate}>
              保存模板
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
