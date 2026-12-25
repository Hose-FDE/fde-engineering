"use client";

import { useState } from "react";
import { Bell, Check, Copy, KeyRound, Palette, Plus, ShieldCheck, UserRound } from "lucide-react";
import { PasswordInput } from "@fde/ui/components/advanced-inputs";
import { Badge } from "@fde/ui/components/badge";
import { Button } from "@fde/ui/components/button";
import { Checkbox } from "@fde/ui/components/checkbox";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@fde/ui/components/tabs";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import { cn } from "@fde/ui/lib/utils";
import { COLOR_MODES, DENSITY_MODES, THEME_PRESETS } from "@/core/theme/theme-presets";
import { useAppTheme } from "@/core/theme/theme-provider";
import {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATION_TOPICS,
  USER_API_KEYS_KEY,
  USER_NOTIF_PREFS_KEY,
  generateApiKeyToken,
  parseApiKeys,
  parseNotificationPrefs,
  userProfileSchema,
} from "@/core/user/user-profile";
import type { NotificationChannels, PersonalApiKey, UserProfile } from "@/core/user/user-profile";
import { useCurrentUser } from "@/core/user/user-provider";

const INITIAL_KEYS: PersonalApiKey[] = [];

const CHANNEL_COLUMNS: { key: keyof NotificationChannels; label: string }[] = [
  { key: "inApp", label: "站内信" },
  { key: "email", label: "邮件" },
  { key: "feishu", label: "飞书" },
  { key: "dingtalk", label: "钉钉" },
];

export function PersonalSettings() {
  const { profile, updateProfile } = useCurrentUser();
  const { colorMode, setColorMode, preset, setPreset, density, setDensity } = useAppTheme();
  const [notifPrefs, setNotifPrefs] = useStoredValue(
    USER_NOTIF_PREFS_KEY,
    DEFAULT_NOTIFICATION_PREFS,
    parseNotificationPrefs,
  );
  const [apiKeys, setApiKeys] = useStoredValue(USER_API_KEYS_KEY, INITIAL_KEYS, parseApiKeys);

  const [draft, setDraft] = useState<UserProfile | null>(null);
  const activeProfile = draft ?? profile;
  const [profileErrors, setProfileErrors] = useState<Partial<Record<keyof UserProfile, string>>>(
    {},
  );
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);

  // 密码表单
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdMessage, setPwdMessage] = useState("");
  const [pwdError, setPwdError] = useState(false);

  // API 密钥创建弹窗
  const [keyDialogOpen, setKeyDialogOpen] = useState(false);
  const [keyName, setKeyName] = useState("");
  const [keyScope, setKeyScope] = useState<"read" | "read_write">("read");
  const [createdToken, setCreatedToken] = useState("");
  const [copied, setCopied] = useState(false);

  const showNotice = (msg: string, isError = false) => {
    setNoticeError(isError);
    setNotice(msg);
  };

  const setProfileField = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    setDraft((prev) => ({ ...(prev ?? profile), [key]: value }));
  };

  const toggleChannel = (topicId: string, channel: keyof NotificationChannels) => {
    const topic = NOTIFICATION_TOPICS.find((t) => t.id === topicId);
    if (topic?.lockInApp && channel === "inApp") return;
    setNotifPrefs((prev) => {
      const current = prev[topicId] ?? {
        inApp: true,
        email: false,
        feishu: false,
        dingtalk: false,
      };
      return { ...prev, [topicId]: { ...current, [channel]: !current[channel] } };
    });
    showNotice("通知偏好已保存。");
  };

  const handleCreateKey = () => {
    const cleanName = keyName.trim();
    if (cleanName.length < 2) return;
    const { token, prefix } = generateApiKeyToken();
    const record: PersonalApiKey = {
      id: `KEY-${crypto.randomUUID().slice(0, 6).toUpperCase()}`,
      name: cleanName,
      prefix,
      scope: keyScope,
      createdAt: new Date().toISOString(),
      expiresAt: "",
      revoked: false,
    };
    setApiKeys((prev) => [record, ...prev]);
    setCreatedToken(token);
    setKeyName("");
    setCopied(false);
  };

  return (
    <PageContainer variant="narrow">
      <PageHeader
        title="个人设置"
        description="管理个人资料、账号安全、界面偏好、通知订阅与 API 密钥。"
      />

      {notice && (
        <div
          role={noticeError ? "alert" : "status"}
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3 text-sm",
            noticeError
              ? "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
              : "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200",
          )}
        >
          {notice}
          <button type="button" className="text-xs underline" onClick={() => setNotice("")}>
            关闭提示
          </button>
        </div>
      )}

      <Tabs defaultValue="profile" className="space-y-5">
        <TabsList className="flex h-auto flex-wrap justify-start gap-1">
          <TabsTrigger value="profile" className="gap-1.5">
            <UserRound className="size-3.5" />
            基础资料
          </TabsTrigger>
          <TabsTrigger value="security" className="gap-1.5">
            <ShieldCheck className="size-3.5" />
            账号与安全
          </TabsTrigger>
          <TabsTrigger value="preferences" className="gap-1.5">
            <Palette className="size-3.5" />
            界面偏好
          </TabsTrigger>
          <TabsTrigger value="notifications" className="gap-1.5">
            <Bell className="size-3.5" />
            通知偏好
          </TabsTrigger>
          <TabsTrigger value="api-keys" className="gap-1.5">
            <KeyRound className="size-3.5" />
            个人 API 密钥
          </TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <form
            noValidate
            className="space-y-5 rounded-xl border bg-card p-6 text-card-foreground"
            onSubmit={(event) => {
              event.preventDefault();
              const result = userProfileSchema.safeParse(activeProfile);
              if (!result.success) {
                const next: Partial<Record<keyof UserProfile, string>> = {};
                for (const issue of result.error.issues) {
                  const key = issue.path[0] as keyof UserProfile;
                  next[key] ??= issue.message;
                }
                setProfileErrors(next);
                return;
              }
              setProfileErrors({});
              try {
                updateProfile(result.data);
                setDraft(null);
                showNotice("个人资料已更新。");
              } catch {
                showNotice("保存失败：浏览器本地存储不可用。", true);
              }
            }}
          >
            <div className="flex items-center gap-4">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-foreground text-lg font-semibold text-background">
                {activeProfile.name.slice(0, 1)}
              </span>
              <div>
                <p className="text-base font-semibold">{activeProfile.name}</p>
                <p className="text-xs text-muted-foreground">
                  {activeProfile.department} · {activeProfile.title}
                </p>
              </div>
            </div>
            <div className="grid gap-4 border-t pt-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="me-name">姓名</Label>
                <Input
                  id="me-name"
                  value={activeProfile.name}
                  onChange={(event) => setProfileField("name", event.target.value)}
                />
                {profileErrors.name && (
                  <p role="alert" className="text-xs text-destructive">
                    {profileErrors.name}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="me-dept">主部门（在组织架构中维护）</Label>
                <Input
                  id="me-dept"
                  value={activeProfile.department}
                  readOnly
                  className="bg-muted/50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="me-title">职务</Label>
                <Input
                  id="me-title"
                  value={activeProfile.title}
                  onChange={(event) => setProfileField("title", event.target.value)}
                />
                {profileErrors.title && (
                  <p role="alert" className="text-xs text-destructive">
                    {profileErrors.title}
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="me-phone">联系电话</Label>
                <Input
                  id="me-phone"
                  value={activeProfile.phone}
                  onChange={(event) => setProfileField("phone", event.target.value)}
                />
                {profileErrors.phone && (
                  <p role="alert" className="text-xs text-destructive">
                    {profileErrors.phone}
                  </p>
                )}
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="me-email">邮箱地址</Label>
                <Input
                  id="me-email"
                  type="email"
                  value={activeProfile.email}
                  onChange={(event) => setProfileField("email", event.target.value)}
                />
                {profileErrors.email && (
                  <p role="alert" className="text-xs text-destructive">
                    {profileErrors.email}
                  </p>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDraft(null)}
                disabled={!draft}
              >
                取消修改
              </Button>
              <Button type="submit">保存资料</Button>
            </div>
          </form>
        </TabsContent>

        <TabsContent value="security">
          <div className="space-y-5">
            <form
              className="space-y-4 rounded-xl border bg-card p-6 text-card-foreground"
              onSubmit={(event) => {
                event.preventDefault();
                if (!currentPwd.trim()) {
                  setPwdError(true);
                  setPwdMessage("请输入当前密码。");
                  return;
                }
                if (newPwd.length < 8) {
                  setPwdError(true);
                  setPwdMessage("新密码长度不能少于 8 位。");
                  return;
                }
                if (newPwd !== confirmPwd) {
                  setPwdError(true);
                  setPwdMessage("两次输入的新密码不一致。");
                  return;
                }
                setCurrentPwd("");
                setNewPwd("");
                setConfirmPwd("");
                setPwdError(false);
                setPwdMessage("密码已更新。");
              }}
            >
              <h2 className="text-sm font-semibold">修改登录密码</h2>
              <div className="grid max-w-md gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="me-current-pwd">当前密码</Label>
                  <PasswordInput
                    id="me-current-pwd"
                    value={currentPwd}
                    onChange={(event) => setCurrentPwd(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="me-new-pwd">新密码（至少 8 位）</Label>
                  <PasswordInput
                    id="me-new-pwd"
                    value={newPwd}
                    onChange={(event) => setNewPwd(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="me-confirm-pwd">确认新密码</Label>
                  <PasswordInput
                    id="me-confirm-pwd"
                    value={confirmPwd}
                    onChange={(event) => setConfirmPwd(event.target.value)}
                  />
                </div>
              </div>
              {pwdMessage && (
                <p
                  role={pwdError ? "alert" : "status"}
                  className={cn(
                    "text-xs",
                    pwdError ? "text-destructive" : "text-emerald-700 dark:text-emerald-300",
                  )}
                >
                  {pwdMessage}
                </p>
              )}
              <Button type="submit" size="sm">
                更新密码
              </Button>
            </form>

            <section className="space-y-3 rounded-xl border bg-card p-6 text-card-foreground">
              <h2 className="text-sm font-semibold">当前登录会话</h2>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-background/60 p-3.5 text-xs">
                <div>
                  <p className="font-medium text-foreground">当前浏览器会话</p>
                  <p className="mt-0.5 text-muted-foreground">本地访问 · 最近活跃：刚刚</p>
                </div>
                <StatusPill tone="success">在线</StatusPill>
              </div>
            </section>
          </div>
        </TabsContent>

        <TabsContent value="preferences">
          <section className="space-y-5 rounded-xl border bg-card p-6 text-card-foreground">
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">色彩模式</p>
              <div className="flex flex-wrap gap-2">
                {COLOR_MODES.map((mode) => (
                  <Button
                    key={mode.id}
                    type="button"
                    size="sm"
                    variant={colorMode === mode.id ? "default" : "outline"}
                    aria-pressed={colorMode === mode.id}
                    onClick={() => setColorMode(mode.id)}
                  >
                    {mode.label}
                  </Button>
                ))}
              </div>
            </div>
            <div className="space-y-2 border-t pt-4">
              <p className="text-xs font-medium text-muted-foreground">界面密度</p>
              <div className="flex flex-wrap gap-2">
                {DENSITY_MODES.map((item) => (
                  <Button
                    key={item.id}
                    type="button"
                    size="sm"
                    variant={density === item.id ? "default" : "outline"}
                    aria-pressed={density === item.id}
                    onClick={() => setDensity(item.id)}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            </div>
            <div className="space-y-2 border-t pt-4">
              <p className="text-xs font-medium text-muted-foreground">主题配色</p>
              <div className="grid gap-2 sm:grid-cols-3">
                {THEME_PRESETS.map((item) => {
                  const selected = preset === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setPreset(item.id)}
                      className={cn(
                        "rounded-lg border p-3 text-left transition-colors",
                        selected
                          ? "border-primary bg-accent/60"
                          : "bg-background/60 hover:bg-muted/60",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-xs font-semibold">
                          <span
                            aria-hidden="true"
                            className="size-3 rounded-full"
                            style={{ backgroundColor: item.swatch }}
                          />
                          {item.label}
                        </span>
                        {selected && <Check className="size-3.5 text-primary" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </TabsContent>

        <TabsContent value="notifications">
          <section className="overflow-hidden rounded-xl border bg-card text-card-foreground">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/50 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 text-left font-medium">通知类型</th>
                    {CHANNEL_COLUMNS.map((col) => (
                      <th key={col.key} className="px-4 py-3 text-center font-medium">
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {NOTIFICATION_TOPICS.map((topic) => {
                    const rowPrefs = notifPrefs[topic.id] ?? {
                      inApp: true,
                      email: false,
                      feishu: false,
                      dingtalk: false,
                    };
                    return (
                      <tr key={topic.id}>
                        <td className="px-5 py-4">
                          <p className="font-medium">{topic.label}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {topic.description}
                          </p>
                        </td>
                        {CHANNEL_COLUMNS.map((col) => {
                          const locked = topic.lockInApp && col.key === "inApp";
                          return (
                            <td key={col.key} className="px-4 py-4 text-center">
                              <Checkbox
                                aria-label={`${topic.label}-${col.label}`}
                                checked={locked ? true : Boolean(rowPrefs[col.key])}
                                disabled={locked}
                                onCheckedChange={() => toggleChannel(topic.id, col.key)}
                              />
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </TabsContent>

        <TabsContent value="api-keys">
          <section className="space-y-4 rounded-xl border bg-card p-6 text-card-foreground">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold">个人 API 密钥</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  用于脚本或外部系统调用，密钥完整内容仅在创建时展示一次。
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setCreatedToken("");
                  setKeyName("");
                  setKeyScope("read");
                  setKeyDialogOpen(true);
                }}
              >
                <Plus className="size-3.5" />
                创建密钥
              </Button>
            </div>
            {apiKeys.length === 0 ? (
              <p className="rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
                暂无个人 API 密钥
              </p>
            ) : (
              <div className="divide-y rounded-lg border">
                {apiKeys.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{item.name}</span>
                        <Badge variant="outline" className="text-[10px]">
                          {item.scope === "read" ? "只读" : "读写"}
                        </Badge>
                        {item.revoked && <StatusPill tone="neutral">已撤销</StatusPill>}
                      </div>
                      <p className="font-mono text-muted-foreground">
                        {item.prefix}•••••••• · 创建于 <DateTimeText value={item.createdAt} />
                      </p>
                    </div>
                    {!item.revoked && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() =>
                          setApiKeys((prev) =>
                            prev.map((k) => (k.id === item.id ? { ...k, revoked: true } : k)),
                          )
                        }
                      >
                        撤销
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </TabsContent>
      </Tabs>

      <Dialog open={keyDialogOpen} onOpenChange={setKeyDialogOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>{createdToken ? "密钥已创建" : "创建个人 API 密钥"}</DialogTitle>
            <DialogDescription>
              {createdToken
                ? "请立即复制保存，关闭窗口后将无法再次查看完整密钥。"
                : "填写密钥用途名称与授权范围。"}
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
                    aria-label="复制密钥"
                    onClick={() => {
                      navigator.clipboard?.writeText(createdToken).catch(() => undefined);
                      setCopied(true);
                    }}
                  >
                    {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  </Button>
                </div>
              </DialogBody>
              <DialogFooter>
                <Button type="button" size="sm" onClick={() => setKeyDialogOpen(false)}>
                  我已保存
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogBody>
                <div className="space-y-1.5">
                  <Label htmlFor="api-key-name">密钥名称</Label>
                  <Input
                    id="api-key-name"
                    value={keyName}
                    onChange={(event) => setKeyName(event.target.value)}
                    placeholder="例如：财务同步脚本"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="api-key-scope">访问范围</Label>
                  <Select
                    value={keyScope}
                    onValueChange={(v) => setKeyScope(v === "read_write" ? "read_write" : "read")}
                  >
                    <SelectTrigger id="api-key-scope" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="read">只读访问</SelectItem>
                      <SelectItem value="read_write">读写访问</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </DialogBody>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setKeyDialogOpen(false)}
                >
                  取消
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={keyName.trim().length < 2}
                  onClick={handleCreateKey}
                >
                  创建
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
