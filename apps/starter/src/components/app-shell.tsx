"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Boxes,
  ChevronRight,
  GitBranch,
  ListChecks,
  Menu,
} from "lucide-react";
import { Button } from "@fde/ui/components/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@fde/ui/components/sheet";
import { cn } from "@fde/ui/lib/utils";

const links = [
  { href: "/reviews", label: "审核记录", icon: ListChecks, section: "业务样板" },
  { href: "/components", label: "组件与状态", icon: Boxes, section: "工程资源" },
  { href: "/standards", label: "工程约定", icon: BookOpen, section: "工程资源" },
];

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="主导航" className="space-y-6 px-3 py-7">
      {["业务样板", "工程资源"].map((section) => (
        <div key={section}>
          <p className="mb-2 px-3 text-[11px] font-medium tracking-wider text-slate-400">
            {section}
          </p>
          <div className="space-y-1">
            {links
              .filter((item) => item.section === section)
              .map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={onNavigate}
                  aria-current={path === href ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                    path === href
                      ? "bg-primary/8 font-medium text-primary"
                      : "text-slate-600 hover:bg-slate-100",
                  )}
                >
                  <Icon className="size-[18px]" />
                  {label}
                  {path === href && <span className="ml-auto size-1.5 rounded-full bg-primary" />}
                </Link>
              ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

function Brand() {
  return (
    <Link href="/reviews" className="flex items-center gap-3" aria-label="FDE Workbench 首页">
      <Image
        src="/branding/hecai-logo-square.jpg"
        width={36}
        height={36}
        alt="合思标识"
        className="size-9 rounded-xl object-cover shadow-sm"
      />
      <span className="text-base font-bold tracking-tight">
        FDE<span className="ml-1.5 font-normal text-slate-500">Workbench</span>
      </span>
    </Link>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const current = links.find((item) => item.href === path)?.label ?? "工作台";
  return (
    <div className="min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-ring"
      >
        跳转到主内容
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r bg-white lg:flex">
        <div className="flex h-[76px] items-center border-b px-5">
          <Brand />
        </div>
        <div className="mx-4 mt-5 flex items-center gap-3 rounded-lg border px-3 py-3">
          <span className="flex size-8 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-600">
            F
          </span>
          <div className="flex-1">
            <p className="text-xs font-semibold">FDE 工程样板</p>
            <p className="mt-0.5 text-[10px] text-slate-400">DEFAULT WORKSPACE</p>
          </div>
        </div>
        <Navigation />
        <div className="mt-auto p-4">
          <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4">
            <p className="text-xs font-semibold text-blue-900">从一致的起点开始</p>
            <p className="mt-2 text-xs leading-5 text-blue-800/70">
              规范、组件和交互样板，随项目一起演进。
            </p>
            <Link
              href="/standards"
              className="mt-3 flex items-center gap-1 text-xs font-medium text-primary"
            >
              查看工程约定
              <ArrowUpRight className="size-3" />
            </Link>
          </div>
          <p className="mt-4 px-1 text-[10px] text-slate-400">FDE ENGINEERING · v0.1.0</p>
        </div>
      </aside>
      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 flex h-[76px] items-center justify-between gap-3 border-b bg-white/95 px-4 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label="打开导航">
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 gap-0">
                <SheetTitle className="border-b p-5">FDE Workbench</SheetTitle>
                <Navigation onNavigate={() => setOpen(false)} />
              </SheetContent>
            </Sheet>
            <span className="hidden sm:inline">工作空间</span>
            <ChevronRight className="hidden size-3 sm:inline" />
            <span className="font-medium text-foreground">{current}</span>
          </div>
          <div className="flex items-center gap-3 sm:gap-5">
            <span className="flex items-center gap-1.5 rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[10px] font-medium text-emerald-700">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              演示环境
            </span>
            <span className="hidden items-center gap-1.5 text-xs text-slate-400 sm:flex">
              <GitBranch className="size-4" />
              GitHub 默认规范
            </span>
            <span
              aria-label="演示用户"
              className="flex size-8 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-white"
            >
              FD
            </span>
          </div>
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          className="page-enter mx-auto max-w-[1600px] space-y-7 px-4 py-7 outline-none sm:px-8 sm:py-9"
        >
          {children}
          <footer className="flex flex-wrap justify-between gap-2 pt-2 text-[11px] text-slate-400">
            <span>FDE Engineering Starter</span>
            <span>模拟业务数据 · 浏览器本地保存 · Asia/Shanghai</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
