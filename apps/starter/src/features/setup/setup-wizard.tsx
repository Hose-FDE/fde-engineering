"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Activity,
  Building2,
  CheckCircle2,
  Database,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@fde/ui/components/alert";
import { PasswordInput } from "@fde/ui/components/advanced-inputs";
import { Button } from "@fde/ui/components/button";
import { Input } from "@fde/ui/components/input";
import { Label } from "@fde/ui/components/label";
import { StatusPill } from "@fde/ui/components/status-pill";
import { useToast } from "@fde/ui/components/toast";
import { cn } from "@fde/ui/lib/utils";
import { useBrand } from "@/core/brand/brand-provider";
import { resolveBrandLogo } from "@/core/brand/brand-settings";
import { DEFAULT_HOME_PATH } from "@/core/navigation";
import { setupInputSchema } from "@/core/setup/setup-config";
import type { SeedMode } from "@/core/setup/setup-config";
import { useSetup } from "@/core/setup/setup-provider";
import { useAppTheme } from "@/core/theme/theme-provider";

type HealthState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "ready"; message: string }
  | { status: "degraded"; message: string }
  | { status: "error"; message: string };

type HealthResponse = {
  ok?: boolean;
  data?: {
    status?: string;
    checks?: {
      env?: { ok?: boolean };
    };
  };
};

export function SetupWizard() {
  const router = useRouter();
  const { toast } = useToast();
  const { brand } = useBrand();
  const { isDark } = useAppTheme();
  const { envSeedMode, activeMode, isClean, initialized, setupState, completeSetup } = useSetup();

  const [tenantName, setTenantName] = useState(brand.tenantName);
  const [tabTitle, setTabTitle] = useState(brand.tabTitle);
  const [rootDeptName, setRootDeptName] = useState("公司总部");
  const [adminName, setAdminName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [dataProfile, setDataProfile] = useState<SeedMode>("clean");
  const [error, setError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthState>({ status: "idle" });

  const logoSrc = resolveBrandLogo(brand, { isDark, collapsed: true });

  const runHealthCheck = async () => {
    setHealth({ status: "checking" });
    try {
      const response = await fetch("/api/health?mode=ready", { cache: "no-store" });
      const body = (await response.json()) as HealthResponse;
      if (response.ok && body.data?.status === "ready") {
        setHealth({ status: "ready", message: "服务运行正常，必需环境变量已就绪。" });
        return;
      }
      if (body.data?.status === "degraded") {
        setHealth({
          status: "degraded",
          message: "服务已启动，但部分生产安全配置（如密钥环境变量）尚未完成。",
        });
        return;
      }
      setHealth({ status: "error", message: "就绪探针返回异常状态，请检查服务端日志。" });
    } catch {
      setHealth({ status: "error", message: "无法连接就绪探针接口，请稍后重试。" });
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const parsed = setupInputSchema.safeParse({
      tenantName,
      tabTitle,
      rootDeptName,
      adminName,
      adminEmail,
      adminPassword,
      dataProfile,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "请检查必填项后重试。");
      return;
    }

    try {
      completeSetup(parsed.data);
      toast({
        title: "初始化已完成",
        description:
          parsed.data.dataProfile === "clean"
            ? "已进入纯净工作台，预置业务记录已清空。"
            : "已加载演示评估数据。",
        tone: "success",
      });
      router.replace(DEFAULT_HOME_PATH);
    } catch {
      setError("保存初始化配置失败，请检查浏览器存储权限后重试。");
    }
  };

  if (isClean && initialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-10">
        <div className="w-full max-w-lg rounded-xl border bg-card p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              <Lock className="size-5" />
            </span>
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-foreground">
                系统已完成初始化
              </h1>
              <p className="text-xs text-muted-foreground">
                纯净模式初始化已锁定，如需修改名称或组织架构请前往系统设置。
              </p>
            </div>
          </div>

          <dl className="mt-6 space-y-2.5 rounded-lg border bg-muted/20 p-4 text-xs">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">租户名称</dt>
              <dd className="font-medium text-foreground">{brand.tenantName}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">当前模式</dt>
              <dd>
                <StatusPill tone="success">
                  {activeMode === "clean" ? "纯净模式" : "演示数据"}
                </StatusPill>
              </dd>
            </div>
            {setupState.rootDeptName && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">根部门</dt>
                <dd className="font-medium text-foreground">{setupState.rootDeptName}</dd>
              </div>
            )}
            {setupState.initializedAt && (
              <div className="flex items-center justify-between gap-4">
                <dt className="text-muted-foreground">初始化时间</dt>
                <dd className="font-mono text-[11px] text-foreground">
                  {setupState.initializedAt.replace("T", " ").slice(0, 19)} UTC
                </dd>
              </div>
            )}
          </dl>

          <div className="mt-6 flex justify-end">
            <Button asChild size="sm">
              <Link href={DEFAULT_HOME_PATH}>前往工作台</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4 py-8 sm:py-12">
      <div className="w-full max-w-2xl rounded-xl border bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoSrc}
                alt={`${brand.tenantName}标识`}
                className="size-full object-cover"
              />
            </span>
            <div>
              <h1 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
                系统初始化
              </h1>
              <p className="text-xs text-muted-foreground">
                首次部署配置企业信息、管理员账号与数据模式。
              </p>
            </div>
          </div>
          <StatusPill tone={envSeedMode === "clean" ? "success" : "warning"}>
            {envSeedMode === "clean" ? "部署默认：纯净" : "当前环境：演示"}
          </StatusPill>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-5 py-5 sm:px-6">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>无法完成初始化</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Building2 className="size-4 text-muted-foreground" />
              <span>企业与浏览器标识</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="setup-tenant-name">租户名称</Label>
                <Input
                  id="setup-tenant-name"
                  value={tenantName}
                  onChange={(event) => setTenantName(event.target.value)}
                  placeholder="例如：星河企业云"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="setup-tab-title">浏览器标签页名称</Label>
                <Input
                  id="setup-tab-title"
                  value={tabTitle}
                  onChange={(event) => setTabTitle(event.target.value)}
                  placeholder="例如：星河业务工作台"
                  required
                />
              </div>
            </div>
          </section>

          <section className="space-y-3 border-t pt-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <ShieldCheck className="size-4 text-muted-foreground" />
              <span>根部门与管理员账号</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="setup-root-dept">根部门名称</Label>
                <Input
                  id="setup-root-dept"
                  value={rootDeptName}
                  onChange={(event) => setRootDeptName(event.target.value)}
                  placeholder="例如：公司总部"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="setup-admin-name">管理员姓名</Label>
                <Input
                  id="setup-admin-name"
                  value={adminName}
                  onChange={(event) => setAdminName(event.target.value)}
                  placeholder="请输入姓名"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="setup-admin-email">管理员邮箱</Label>
                <Input
                  id="setup-admin-email"
                  type="email"
                  value={adminEmail}
                  onChange={(event) => setAdminEmail(event.target.value)}
                  placeholder="admin@company.com"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="setup-admin-password">管理员密码</Label>
                <PasswordInput
                  id="setup-admin-password"
                  value={adminPassword}
                  onChange={(event) => setAdminPassword(event.target.value)}
                  placeholder="至少 8 位字符"
                  autoComplete="new-password"
                  required
                />
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              当前配置与密码仅在当前浏览器校验和保存，不写入服务端数据库；正式上线前需接入后端初始化接口。
            </p>
          </section>

          <section className="space-y-3 border-t pt-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Database className="size-4 text-muted-foreground" />
              <span>数据初始化模式</span>
            </div>
            <div
              role="radiogroup"
              aria-label="数据初始化模式"
              className="grid gap-3 sm:grid-cols-2"
            >
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors",
                  dataProfile === "clean"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:bg-muted/40",
                )}
              >
                <input
                  type="radio"
                  name="dataProfile"
                  value="clean"
                  checked={dataProfile === "clean"}
                  onChange={() => setDataProfile("clean")}
                  className="mt-0.5 accent-primary"
                />
                <span className="space-y-1">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                    <Sparkles className="size-3.5 text-primary" />
                    纯净模式（推荐生产）
                  </span>
                  <span className="block text-[11px] leading-4 text-muted-foreground">
                    仅创建根部门与管理员账号，业务记录、待办、日志、通知与密钥全部为空，并隐藏重置按钮。
                  </span>
                </span>
              </label>
              <label
                className={cn(
                  "flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 transition-colors",
                  dataProfile === "demo"
                    ? "border-primary bg-primary/5"
                    : "border-border hover:bg-muted/40",
                )}
              >
                <input
                  type="radio"
                  name="dataProfile"
                  value="demo"
                  checked={dataProfile === "demo"}
                  onChange={() => setDataProfile("demo")}
                  className="mt-0.5 accent-primary"
                />
                <span className="space-y-1">
                  <span className="block text-xs font-medium text-foreground">
                    演示数据（仅评估）
                  </span>
                  <span className="block text-[11px] leading-4 text-muted-foreground">
                    写入合成审核记录、组织架构、待办与审计日志，适合内部演示或功能评估。
                  </span>
                </span>
              </label>
            </div>
            {dataProfile === "demo" && (
              <Alert variant="warning">
                <AlertTitle>请勿用于正式生产环境</AlertTitle>
                <AlertDescription>
                  演示模式会写入预置示例人员与业务单据，并保留「重置数据」操作入口。
                </AlertDescription>
              </Alert>
            )}
          </section>

          <section className="space-y-2.5 border-t pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <Activity className="size-4 text-muted-foreground" />
                <span>运行环境检测</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={runHealthCheck}
                disabled={health.status === "checking"}
              >
                {health.status === "checking" ? "检测中…" : "检测环境状态"}
              </Button>
            </div>
            {health.status !== "idle" && health.status !== "checking" && (
              <Alert
                variant={
                  health.status === "ready"
                    ? "success"
                    : health.status === "degraded"
                      ? "warning"
                      : "destructive"
                }
              >
                {health.status === "ready" && <CheckCircle2 />}
                <AlertTitle>
                  {health.status === "ready"
                    ? "环境检测通过"
                    : health.status === "degraded"
                      ? "环境部分就绪"
                      : "环境检测失败"}
                </AlertTitle>
                <AlertDescription>{health.message}</AlertDescription>
              </Alert>
            )}
          </section>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-4">
            <Button type="button" variant="ghost" size="sm" asChild>
              <Link href={DEFAULT_HOME_PATH}>返回工作台</Link>
            </Button>
            <Button type="submit" size="sm">
              完成初始化并进入工作台
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
