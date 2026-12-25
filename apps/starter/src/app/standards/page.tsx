import { ArrowRight, Blocks, GitPullRequest, ShieldCheck } from "lucide-react";
import { PageContainer } from "@fde/ui/components/page-container";
import { PageHeader } from "@fde/ui/components/page-header";

const rules = [
  {
    icon: Blocks,
    title: "一个默认起点",
    text: "Next.js、React、TypeScript 与 Tailwind。Go 服务按项目需求增加；已有项目按需渐进接入。",
    tag: "技术基线",
  },
  {
    icon: GitPullRequest,
    title: "让协作可审查",
    text: "默认按 GitHub 的分支、Issue、PR 与 CI 协作。是否同步到公司仓库，由具体项目约定。",
    tag: "GitHub first",
  },
  {
    icon: ShieldCheck,
    title: "让规范能执行",
    text: "格式、Lint、类型、领域测试、生产构建与浏览器测试进入持续集成。接口与权限由服务端负责。",
    tag: "自动化质量",
  },
];
export default function StandardsPage() {
  return (
    <PageContainer>
      <PageHeader title="工程约定" description="团队技术基线、协作流程与质量检查要求摘要。" />
      <div className="grid gap-4 xl:grid-cols-3">
        {rules.map(({ icon: Icon, title, text }) => (
          <article key={title} className="rounded-xl border bg-card p-6 text-card-foreground">
            <Icon className="size-6 text-primary" />
            <h2 className="mt-4 text-lg font-semibold">{title}</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">{text}</p>
          </article>
        ))}
      </div>
      <section className="space-y-6 rounded-xl border bg-card p-6 text-card-foreground sm:p-8">
        <h2 className="font-semibold">从共享基础到具体业务</h2>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <code className="rounded-lg bg-accent px-4 py-3 text-accent-foreground">packages/ui</code>
          <ArrowRight className="size-4 text-muted-foreground" />
          <code className="rounded-lg bg-muted px-4 py-3">apps/starter/src/core</code>
          <ArrowRight className="size-4 text-muted-foreground" />
          <code className="rounded-lg bg-muted px-4 py-3">apps/starter/src/features</code>
          <ArrowRight className="size-4 text-muted-foreground" />
          <span className="rounded-lg bg-emerald-50 px-4 py-3 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            项目服务与适配器
          </span>
        </div>
        <ul className="list-disc space-y-3 pl-5 text-sm leading-7 text-muted-foreground">
          <li>共享 UI 只接收数据与操作，不读取租户、身份或业务接口。</li>
          <li>应用核心层统一管理主题预设、前端权限契约与轻量模块扩展插槽。</li>
          <li>特性模块管理数据校验、筛选与编辑；金额以整数分保存，日期带时区。</li>
          <li>服务适配层连接真实接口；鉴权、数据权限、幂等与审计由服务端实施。</li>
          <li>新增依赖、公共接口变化、规范例外，通过 PR 说明理由和影响。</li>
        </ul>
        <div className="rounded-lg border border-dashed p-4 text-xs leading-6 text-muted-foreground">
          完整规范见仓库 README、AGENTS.md 与 docs/03–07。
        </div>
      </section>
    </PageContainer>
  );
}
