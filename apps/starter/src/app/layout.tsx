import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { AppProviders } from "@/core/app-providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "合思企业工作台",
  description: "企业业务审核与系统管理工作台。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <AppProviders>
          <AppShell>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
