"use client";

import { Bell, Building2, KeyRound, Network, ShieldCheck } from "lucide-react";
import { defineFeatureModule } from "@/core/extensions/types";

const ORG_BRAND_SECTION = { id: "org-brand", title: "组织与品牌", order: 10 } as const;
const INTEGRATION_SECURITY_SECTION = {
  id: "integration-security",
  title: "集成与安全",
  order: 20,
} as const;

export const settingsModule = defineFeatureModule({
  id: "feature-settings",
  name: "系统设置",
  version: "0.4.0",
  description: "组织架构、品牌标识、审计日志、通知中心与系统 API 密钥",
  kind: "core",
  routes: [
    {
      id: "settings-org",
      path: "/settings/org",
      title: "组织架构",
      groupId: "settings",
      section: ORG_BRAND_SECTION,
      order: 10,
      icon: Network,
    },
    {
      id: "settings-branding",
      path: "/settings/branding",
      title: "品牌设置",
      groupId: "settings",
      section: ORG_BRAND_SECTION,
      order: 20,
      icon: Building2,
    },
    {
      id: "settings-notifications",
      path: "/settings/notifications",
      title: "通知中心",
      groupId: "settings",
      section: INTEGRATION_SECURITY_SECTION,
      order: 10,
      icon: Bell,
    },
    {
      id: "settings-api-keys",
      path: "/settings/api-keys",
      title: "API 密钥",
      groupId: "settings",
      section: INTEGRATION_SECURITY_SECTION,
      order: 20,
      icon: KeyRound,
    },
    {
      id: "settings-audit",
      path: "/settings/audit",
      title: "审计日志",
      groupId: "settings",
      section: INTEGRATION_SECURITY_SECTION,
      order: 30,
      icon: ShieldCheck,
    },
  ],
});
