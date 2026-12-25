"use client";

import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@fde/ui/components/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@fde/ui/components/tabs";
import { cn } from "@fde/ui/lib/utils";

export type AuthProviderTab = {
  id: string;
  label: string;
  content: ReactNode;
};

/**
 * 统一登录外壳组件：支持品牌标识区、错误提示、账号密码与多种 SSO/扫码方式插槽切换。
 */
export function AuthShell({
  logo,
  title,
  description,
  error,
  providers,
  defaultProviderId,
  footer,
  className,
}: {
  logo?: ReactNode;
  title: string;
  description?: string;
  error?: string | null;
  providers: readonly AuthProviderTab[];
  defaultProviderId?: string;
  footer?: ReactNode;
  className?: string;
}) {
  const initialTab = defaultProviderId ?? providers[0]?.id ?? "password";
  return (
    <div
      data-slot="auth-shell"
      className={cn(
        "flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground",
        className,
      )}
    >
      <div className="w-full max-w-md space-y-5 rounded-2xl border bg-card p-6 shadow-sm sm:p-7">
        <div className="flex flex-col items-center gap-2 text-center">
          {logo}
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="text-xs leading-5 text-muted-foreground">{description}</p>}
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {providers.length <= 1 ? (
          providers[0]?.content
        ) : (
          <Tabs defaultValue={initialTab} className="space-y-4">
            <TabsList className="w-full">
              {providers.map((provider) => (
                <TabsTrigger key={provider.id} value={provider.id} className="flex-1 text-xs">
                  {provider.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {providers.map((provider) => (
              <TabsContent key={provider.id} value={provider.id} className="mt-0">
                {provider.content}
              </TabsContent>
            ))}
          </Tabs>
        )}

        {footer && (
          <div className="border-t pt-4 text-center text-[11px] text-muted-foreground">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
