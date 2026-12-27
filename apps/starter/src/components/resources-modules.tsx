"use client";

import { BookOpen, Boxes } from "lucide-react";
import { defineFeatureModule } from "@/core/extensions/types";

const PLATFORM_STANDARDS_SECTION = {
  id: "platform-standards",
  title: "平台与规范",
  order: 30,
} as const;

export const componentsModule = defineFeatureModule({
  id: "resource-components",
  name: "组件与状态目录",
  version: "0.2.0",
  description: "基础控件、反馈状态与常用业务区块说明",
  kind: "core",
  routes: [
    {
      id: "components",
      path: "/components",
      title: "组件与状态",
      groupId: "settings",
      section: PLATFORM_STANDARDS_SECTION,
      order: 20,
      icon: Boxes,
    },
  ],
});

export const standardsModule = defineFeatureModule({
  id: "resource-standards",
  name: "工程约定摘要",
  version: "0.1.0",
  description: "团队技术基线、协作规范与分层约定",
  kind: "core",
  routes: [
    {
      id: "standards",
      path: "/standards",
      title: "工程约定",
      groupId: "settings",
      section: PLATFORM_STANDARDS_SECTION,
      order: 30,
      icon: BookOpen,
    },
  ],
});
