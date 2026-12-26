"use client";

import { useMemo, useState } from "react";
import { Check, Copy, KeyRound, Plus, ShieldAlert, Trash2 } from "lucide-react";
import { Alert, AlertDescription } from "@fde/ui/components/alert";
import { Badge } from "@fde/ui/components/badge";
import { Button } from "@fde/ui/components/button";
import { ConfirmDialog } from "@fde/ui/components/confirm-dialog";
import { DataTable } from "@fde/ui/components/data-table";
import type { ColumnDef, DataTableColumnMeta } from "@fde/ui/components/data-table";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@fde/ui/components/select";
import { StatusPill } from "@fde/ui/components/status-pill";
import { Switch } from "@fde/ui/components/switch";
import { useToast } from "@fde/ui/components/toast";
import { Tooltip, TooltipContent, TooltipTrigger } from "@fde/ui/components/tooltip";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import { useSetup } from "@/core/setup/setup-provider";
import {
  SYSTEM_API_KEYS_STORAGE_KEY,
  createClientKeyPreview,
  getApiKeyStatus,
  initialSystemApiKeys,
  parseSystemApiKeys,
} from "./api-keys-domain";
import type { ApiKeyScope, SystemApiKey } from "./api-keys-domain";

const getRowId = (row: SystemApiKey) => row.id;
const EMPTY_KEYS: SystemApiKey[] = [];

export function ApiKeysSettings() {
  const { toast } = useToast();
  const { isDemo } = useSetup();
  const [keys, setKeys] = useStoredValue(
    SYSTEM_API_KEYS_STORAGE_KEY,
    isDemo ? initialSystemApiKeys : EMPTY_KEYS,
    parseSystemApiKeys,
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [scope, setScope] = useState<ApiKeyScope>("read");
  const [expiresAt, setExpiresAt] = useState("2027-12-31");
  const [revokeTarget, setRevokeTarget] = useState<SystemApiKey | null>(null);

  const handleCreate = () => {
    if (name.trim().length < 2) return;
    const generated = createClientKeyPreview();
    const record: SystemApiKey = {
      id: `SK-${Date.now().toString().slice(-6)}`,
      name: name.trim(),
      prefix: generated.prefix,
      scope,
      description: description.trim(),
      enabled: true,
      revoked: false,
      createdAt: new Date().toISOString(),
      expiresAt,
      lastUsedAt: "",
    };
    setKeys((prev) => [record, ...prev]);
    setCreatedToken(generated.token);
    setCopied(false);
    setName("");
    setDescription("");
    toast({
      title: "系统 API 密钥已创建",
      description: `请及时保存「${record.name}」的明文密钥`,
      tone: "success",
    });
  };

  const columns = useMemo<ColumnDef<SystemApiKey>[]>(
    () => [
      {
        id: "name",
        accessorKey: "name",
        header: "密钥名称 / 用途",
        size: 240,
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium">{row.original.name}</p>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              {row.original.description || row.original.id}
            </p>
          </div>
        ),
      },
      {
        id: "prefix",
        accessorKey: "prefix",
        header: "前缀",
        size: 140,
        cell: ({ row }) => (
          <code className="rounded bg-muted px-1.5 py-0.5 text-[11px] text-foreground">
            {row.original.prefix}…
          </code>
        ),
      },
      {
        id: "scope",
        accessorKey: "scope",
        header: "授权范围",
        size: 110,
        cell: ({ row }) => (
          <Badge variant="outline" className="font-normal">
            {row.original.scope === "read" ? "只读" : "读写"}
          </Badge>
        ),
      },
      {
        id: "status",
        header: "状态",
        size: 100,
        cell: ({ row }) => {
          const meta = getApiKeyStatus(row.original);
          return <StatusPill tone={meta.tone}>{meta.label}</StatusPill>;
        },
      },
      {
        id: "expiresAt",
        accessorKey: "expiresAt",
        header: "过期日期",
        size: 115,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground tabular-nums">
            {row.original.expiresAt || "长期有效"}
          </span>
        ),
      },
      {
        id: "lastUsedAt",
        accessorKey: "lastUsedAt",
        header: "最近调用",
        size: 165,
        cell: ({ row }) =>
          row.original.lastUsedAt ? (
            <span className="text-xs text-muted-foreground">
              <DateTimeText value={row.original.lastUsedAt} />
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">暂未使用</span>
          ),
      },
      {
        id: "actions",
        header: "操作",
        size: 130,
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
        meta: { fixed: "right", align: "center" } satisfies DataTableColumnMeta,
        cell: ({ row }) => (
          <div className="flex items-center justify-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="inline-flex">
                  <Switch
                    size="sm"
                    aria-label={`${row.original.enabled ? "停用" : "启用"}${row.original.name}`}
                    disabled={row.original.revoked}
                    checked={row.original.enabled && !row.original.revoked}
                    onCheckedChange={(checked) => {
                      setKeys((prev) =>
                        prev.map((item) =>
                          item.id === row.original.id ? { ...item, enabled: checked } : item,
                        ),
                      );
                      toast({
                        title: checked ? "密钥已启用" : "密钥已停用",
                        description: row.original.name,
                        tone: "default",
                      });
                    }}
                  />
                </span>
              </TooltipTrigger>
              <TooltipContent>{row.original.enabled ? "停用密钥" : "启用密钥"}</TooltipContent>
            </Tooltip>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              disabled={row.original.revoked}
              aria-label={`吊销 ${row.original.name}`}
              className="text-muted-foreground hover:text-destructive"
              onClick={() => setRevokeTarget(row.original)}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [setKeys, toast],
  );

  return (
    <PageContainer>
      <PageHeader
        title="系统 API 密钥"
        actions={
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setCreatedToken(null);
              setCreateOpen(true);
            }}
          >
            <Plus className="size-3.5" />
            创建系统密钥
          </Button>
        }
      />

      <Alert variant="warning">
        <ShieldAlert />
        <AlertDescription>
          调用方请通过请求头 <code>x-api-key</code>{" "}
          携带密钥；密钥明文仅在创建时展示一次，服务端仅保存哈希值。
        </AlertDescription>
      </Alert>

      <section
        className="overflow-hidden rounded-xl border bg-card shadow-xs"
        aria-label="系统 API 密钥列表"
      >
        <DataTable
          data={keys}
          columns={columns}
          getRowId={getRowId}
          storageKey="fde.ui.system-api-keys.v1"
          pageSize={10}
        />
      </section>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setCreatedToken(null);
        }}
      >
        <DialogContent size="sm" preventOutsideClose={Boolean(createdToken)}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="size-4 text-primary" />
              {createdToken ? "密钥已创建" : "创建系统 API 密钥"}
            </DialogTitle>
            <DialogDescription>
              {createdToken
                ? "请立即复制保存，关闭窗口后将无法再次查看完整明文。"
                : "用于定时脚本、外部集成或系统间回调鉴权。"}
            </DialogDescription>
          </DialogHeader>
          {createdToken ? (
            <>
              <DialogBody>
                <div className="flex items-center gap-2 rounded-lg border bg-muted p-3">
                  <code className="min-w-0 flex-1 break-all text-xs">{createdToken}</code>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    aria-label="复制系统密钥"
                    onClick={() => {
                      navigator.clipboard?.writeText(createdToken).catch(() => undefined);
                      setCopied(true);
                      toast({ title: "已复制到剪贴板", tone: "success" });
                    }}
                  >
                    {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  </Button>
                </div>
              </DialogBody>
              <DialogFooter>
                <Button type="button" size="sm" onClick={() => setCreateOpen(false)}>
                  我已保存
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogBody>
                <div className="space-y-1.5">
                  <Label htmlFor="sys-key-name">密钥名称</Label>
                  <Input
                    id="sys-key-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="例如：数据仓库同步"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sys-key-scope">授权范围</Label>
                  <Select
                    value={scope}
                    onValueChange={(v) => setScope(v === "read_write" ? "read_write" : "read")}
                  >
                    <SelectTrigger id="sys-key-scope" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="read">只读访问</SelectItem>
                      <SelectItem value="read_write">读写访问</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sys-key-expires">过期日期</Label>
                  <Input
                    id="sys-key-expires"
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sys-key-desc">用途说明（选填）</Label>
                  <Input
                    id="sys-key-desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="简要说明调用系统与频次"
                  />
                </div>
              </DialogBody>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCreateOpen(false)}
                >
                  取消
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={name.trim().length < 2}
                  onClick={handleCreate}
                >
                  创建
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => {
          if (!open) setRevokeTarget(null);
        }}
        title="确认吊销该系统密钥？"
        description={
          revokeTarget
            ? `吊销「${revokeTarget.name}」后，使用该密钥的所有集成请求将立即失效且不可恢复。`
            : ""
        }
        confirmLabel="确认吊销"
        variant="destructive"
        onConfirm={() => {
          if (!revokeTarget) return;
          setKeys((prev) =>
            prev.map((item) =>
              item.id === revokeTarget.id ? { ...item, enabled: false, revoked: true } : item,
            ),
          );
          toast({ title: "系统密钥已吊销", description: revokeTarget.name, tone: "warning" });
          setRevokeTarget(null);
        }}
      />
    </PageContainer>
  );
}
