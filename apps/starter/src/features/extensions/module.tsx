"use client";

import { SlidersHorizontal } from "lucide-react";
import { defineFeatureModule } from "@/core/extensions/types";

export const extensionsCenterModule = defineFeatureModule({
  id: "feature-extensions",
  name: "扩展与主题中心",
  version: "0.2.0",
  description: "管理可选扩展启停、挂载状态、品牌预设与显示密度",
  kind: "core",
  routes: [
    {
      id: "extensions",
      path: "/extensions",
      title: "扩展与主题",
      groupId: "settings",
      section: { id: "platform-standards", title: "平台与规范", order: 30 },
      order: 10,
      icon: SlidersHorizontal,
    },
  ],
});
