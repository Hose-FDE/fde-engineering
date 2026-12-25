"use client";

import { Bell, Building2, KeyRound, Network, ShieldCheck } from "lucide-react";
import { defineFeatureModule } from "@/core/extensions/types";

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
      order: 10,
      icon: Network,
    },
    {
      id: "settings-branding",
      path: "/settings/branding",
      title: "品牌设置",
      groupId: "settings",
      order: 20,
      icon: Building2,
    },
    {
      id: "settings-audit",
      path: "/settings/audit",
      title: "审计日志",
      groupId: "settings",
      order: 25,
      icon: ShieldCheck,
    },
    {
      id: "settings-notifications",
      path: "/settings/notifications",
      title: "通知中心",
      groupId: "settings",
      order: 28,
      icon: Bell,
    },
    {
      id: "settings-api-keys",
      path: "/settings/api-keys",
      title: "API 密钥",
      groupId: "settings",
      order: 29,
      icon: KeyRound,
    },
  ],
});
