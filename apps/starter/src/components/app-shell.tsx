"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Briefcase,
  ChevronDown,
  ChevronRight,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from "lucide-react";
import { Button } from "@fde/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@fde/ui/components/dropdown-menu";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@fde/ui/components/sheet";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import { cn } from "@fde/ui/lib/utils";
import { BrandHeadSync, BrandWatermark, useBrand } from "@/core/brand/brand-provider";
import { DEFAULT_BRAND_SETTINGS, resolveBrandLogo } from "@/core/brand/brand-settings";
import { ExtensionSlot, useExtensions } from "@/core/extensions/extension-runtime";
import type { NavGroupId } from "@/core/extensions/types";
import { DEFAULT_HOME_PATH } from "@/core/navigation";
import { useSetup } from "@/core/setup/setup-provider";
import { useAppTheme } from "@/core/theme/theme-provider";
import { SignInScreen, UserMenu } from "@/core/user/user-menu";
import { useCurrentUser } from "@/core/user/user-provider";

const SIDEBAR_COLLAPSED_KEY = "fde.ui.sidebar-collapsed.v1";
const OPEN_GROUPS_KEY = "fde.ui.nav-open-groups.v1";
const DEFAULT_OPEN_GROUPS: NavGroupId[] = ["business", "settings"];

const groupIcons: Record<NavGroupId, typeof Briefcase> = {
  business: Briefcase,
  settings: Settings,
};

function parseCollapsed(raw: string): boolean {
  try {
    return JSON.parse(raw) === true;
  } catch {
    return false;
  }
}

function parseOpenGroups(raw: string): NavGroupId[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_OPEN_GROUPS;
    return parsed.filter((id): id is NavGroupId => id === "business" || id === "settings");
  } catch {
    return DEFAULT_OPEN_GROUPS;
  }
}

function TenantBrand({ collapsed }: { collapsed?: boolean }) {
  const { brand } = useBrand();
  const { isDark } = useAppTheme();
  const logoSrc = resolveBrandLogo(brand, { isDark, collapsed: Boolean(collapsed) });
  const logoAlt =
    brand.tenantName === DEFAULT_BRAND_SETTINGS.tenantName ? "合思标识" : `${brand.tenantName}标识`;
  return (
    <Link
      href={DEFAULT_HOME_PATH}
      aria-label={`${brand.tenantName} 首页`}
      className={cn("flex min-w-0 items-center gap-2.5", collapsed && "justify-center")}
    >
      <span className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border/60 bg-muted shadow-xs">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} alt={logoAlt} className="size-full object-cover" />
      </span>
      {!collapsed && (
        <span className="truncate text-sm font-semibold tracking-tight text-foreground">
          {brand.tenantName}
        </span>
      )}
    </Link>
  );
}

function NavigationTree({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const path = usePathname();
  const { navigationTree } = useExtensions();
  const [openGroups, setOpenGroups] = useStoredValue<NavGroupId[]>(
    OPEN_GROUPS_KEY,
    DEFAULT_OPEN_GROUPS,
    parseOpenGroups,
  );

  const toggleGroup = (groupId: NavGroupId) => {
    setOpenGroups((previous) =>
      previous.includes(groupId)
        ? previous.filter((item) => item !== groupId)
        : [...previous, groupId],
    );
  };

  if (collapsed) {
    return (
      <nav aria-label="主导航" className="flex flex-col items-center gap-1.5 px-2 py-2.5">
        {navigationTree.map((group) => {
          const GroupIcon = groupIcons[group.id];
          const hasActiveChild = group.items.some((item) => path === item.path);
          return (
            <DropdownMenu key={group.id}>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={group.title}
                  title={group.title}
                  className={cn(
                    "size-10 rounded-lg",
                    hasActiveChild
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <GroupIcon className="size-[18px]" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="right" align="start" sideOffset={8} className="w-48">
                <DropdownMenuLabel className="text-xs font-semibold text-foreground">
                  {group.title}
                </DropdownMenuLabel>
                {group.sections.map((section, sectionIndex) => (
                  <div key={section.id}>
                    {(sectionIndex > 0 || section.title) && <DropdownMenuSeparator />}
                    {section.title && (
                      <DropdownMenuLabel className="py-1 text-[11px] font-medium text-muted-foreground">
                        {section.title}
                      </DropdownMenuLabel>
                    )}
                    {section.items.map(({ path: routePath, title, icon: Icon }) => {
                      const isActive = path === routePath;
                      return (
                        <DropdownMenuItem key={routePath} asChild>
                          <Link
                            href={routePath}
                            onClick={onNavigate}
                            aria-current={isActive ? "page" : undefined}
                            className={cn(isActive && "bg-primary/10 font-medium text-primary")}
                          >
                            {Icon && <Icon className="size-4" />}
                            <span>{title}</span>
                          </Link>
                        </DropdownMenuItem>
                      );
                    })}
                  </div>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="主导航" className="space-y-1.5 px-2.5 py-2.5">
      {navigationTree.map((group) => {
        const GroupIcon = groupIcons[group.id];
        const isOpen = openGroups.includes(group.id);
        const hasActiveChild = group.items.some((item) => path === item.path);
        return (
          <div key={group.id} className="space-y-0.5">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggleGroup(group.id)}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors hover:bg-muted",
                hasActiveChild ? "text-foreground" : "text-muted-foreground",
              )}
            >
              <GroupIcon className="size-4 shrink-0" />
              <span className="truncate">{group.title}</span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "ml-auto size-3.5 shrink-0 text-muted-foreground transition-transform",
                  !isOpen && "-rotate-90",
                )}
              />
            </button>
            {isOpen && (
              <div className="ml-3.5 space-y-2 border-l border-border pl-2.5">
                {group.sections.map((section) => (
                  <div key={section.id} className="space-y-0.5">
                    {section.title && (
                      <div className="px-2.5 pt-1 text-[11px] font-medium text-muted-foreground/80">
                        {section.title}
                      </div>
                    )}
                    {section.items.map(({ path: routePath, title, icon: Icon }) => {
                      const isActive = path === routePath;
                      return (
                        <Link
                          key={routePath}
                          href={routePath}
                          onClick={onNavigate}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13px] transition-colors",
                            isActive
                              ? "bg-primary/10 font-medium text-primary"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground",
                          )}
                        >
                          {Icon && <Icon className="size-3.5 shrink-0" />}
                          <span className="truncate">{title}</span>
                        </Link>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useStoredValue<boolean>(
    SIDEBAR_COLLAPSED_KEY,
    false,
    parseCollapsed,
  );
  const path = usePathname();
  const router = useRouter();
  const { resolveRouteMeta } = useExtensions();
  const { signedIn, profile } = useCurrentUser();
  const { brand } = useBrand();
  const { isClean, initialized } = useSetup();
  const needsSetupRedirect = isClean && !initialized && path !== "/setup";

  useEffect(() => {
    if (needsSetupRedirect) {
      router.replace("/setup");
    }
  }, [needsSetupRedirect, router]);

  const current =
    path === "/me" ? { groupTitle: "个人中心", title: "个人设置" } : resolveRouteMeta(path);

  if (path === "/setup") {
    return (
      <>
        <BrandHeadSync />
        {children}
      </>
    );
  }

  if (needsSetupRedirect) {
    return <BrandHeadSync />;
  }

  if (!signedIn) {
    return (
      <>
        <BrandHeadSync />
        <SignInScreen />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <BrandHeadSync />
      <BrandWatermark fallbackText={`${brand.tenantName} · ${profile.name}`} />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-ring"
      >
        跳转到主内容
      </a>
      <aside
        data-collapsed={collapsed ? "true" : "false"}
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden flex-col border-r bg-card transition-[width] duration-200 lg:flex",
          collapsed ? "w-16" : "w-56",
        )}
      >
        <div
          className={cn(
            "flex h-12 shrink-0 items-center border-b",
            collapsed ? "justify-center px-2" : "px-3.5",
          )}
        >
          <TenantBrand collapsed={collapsed} />
        </div>
        <div className="flex-1 overflow-y-auto">
          <NavigationTree collapsed={collapsed} />
        </div>
        <div className="mt-auto border-t p-2">
          <Button
            type="button"
            variant="ghost"
            size={collapsed ? "icon" : "sm"}
            aria-label={collapsed ? "展开菜单" : "收起菜单"}
            title={collapsed ? "展开菜单" : "收起菜单"}
            onClick={() => setCollapsed((previous) => !previous)}
            className={cn(
              "text-muted-foreground hover:text-foreground",
              collapsed ? "mx-auto flex size-10" : "w-full justify-start gap-2.5 px-3",
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-[18px]" />
            ) : (
              <>
                <PanelLeftClose className="size-[18px]" />
                <span>收起菜单</span>
              </>
            )}
          </Button>
        </div>
      </aside>
      <div className={cn("transition-[padding] duration-200", collapsed ? "lg:pl-16" : "lg:pl-56")}>
        <header className="sticky top-0 z-20 flex h-12 items-center justify-between gap-2 border-b bg-card/95 px-3 backdrop-blur sm:gap-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground sm:gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label="打开导航">
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" size="sm">
                <div className="flex h-12 shrink-0 items-center border-b px-4">
                  <SheetTitle className="sr-only">{brand.tenantName} 导航菜单</SheetTitle>
                  <TenantBrand />
                </div>
                <div className="flex-1 overflow-y-auto">
                  <NavigationTree onNavigate={() => setMobileOpen(false)} />
                </div>
              </SheetContent>
            </Sheet>
            <span className="hidden sm:inline">{current.groupTitle}</span>
            {current.sectionTitle && (
              <span className="hidden items-center gap-2 md:inline-flex">
                <ChevronRight className="size-3" />
                <span>{current.sectionTitle}</span>
              </span>
            )}
            <ChevronRight className="hidden size-3 sm:inline" />
            <span className="truncate font-medium text-foreground">{current.title}</span>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <ExtensionSlot name="header.actions" context={{}} />
            <UserMenu />
          </div>
        </header>
        <main
          id="main-content"
          tabIndex={-1}
          className="page-enter space-y-3 px-3 py-3 outline-none sm:px-5 sm:py-4"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
