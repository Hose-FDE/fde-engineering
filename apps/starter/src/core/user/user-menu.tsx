"use client";

import Link from "next/link";
import { useState } from "react";
import { LogOut, UserRound } from "lucide-react";
import { Button } from "@fde/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@fde/ui/components/dropdown-menu";
import { Input } from "@fde/ui/components/input";
import { Label } from "@fde/ui/components/label";
import { PasswordInput } from "@fde/ui/components/advanced-inputs";
import { useBrand } from "../brand/brand-provider";
import { DEFAULT_BRAND_SETTINGS, resolveBrandLogo } from "../brand/brand-settings";
import { useAppTheme } from "../theme/theme-provider";
import { useCurrentUser } from "./user-provider";

export function UserMenu() {
  const { profile, signOut } = useCurrentUser();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          aria-label="用户菜单"
          className="h-9 gap-2 rounded-full px-1.5 sm:pr-2.5"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-xs font-semibold text-background">
            {profile.name.slice(0, 1)}
          </span>
          <span className="hidden max-w-24 truncate text-xs font-medium text-foreground sm:inline">
            {profile.name}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">{profile.name}</p>
            <p className="text-xs text-muted-foreground">
              {profile.department} · {profile.title}
            </p>
            <p className="truncate text-[11px] text-muted-foreground">{profile.email}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/me">
            <UserRound />
            个人设置
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => signOut()}>
          <LogOut />
          退出登录
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function SignInScreen() {
  const { brand } = useBrand();
  const { isDark } = useAppTheme();
  const { profile, signIn } = useCurrentUser();
  const [email, setEmail] = useState(profile.email);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const logoSrc = resolveBrandLogo(brand, { isDark, collapsed: false });

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border bg-card p-8 shadow-sm">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="size-12 overflow-hidden rounded-xl border border-border/60 bg-muted shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoSrc}
              alt={
                brand.tenantName === DEFAULT_BRAND_SETTINGS.tenantName
                  ? "合思标识"
                  : `${brand.tenantName}标识`
              }
              className="size-full object-cover"
            />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">{brand.tenantName}</h1>
            <p className="mt-1 text-xs text-muted-foreground">请登录账号以继续访问工作空间</p>
          </div>
        </div>
        <form
          noValidate
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!email.trim()) {
              setError("请输入邮箱账号。");
              document.getElementById("signin-email")?.focus();
              return;
            }
            if (!password.trim()) {
              setError("请输入登录密码。");
              document.getElementById("signin-password")?.focus();
              return;
            }
            setError("");
            signIn(email);
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="signin-email">邮箱账号</Label>
            <Input
              id="signin-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="signin-password">登录密码</Label>
            <PasswordInput
              id="signin-password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="请输入密码"
            />
          </div>
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full">
            登录
          </Button>
        </form>
      </div>
    </div>
  );
}
