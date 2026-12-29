"use client";

import { Inbox } from "lucide-react";
import { defineFeatureModule } from "@/core/extensions/types";

export const todosModule = defineFeatureModule({
  id: "feature-todos",
  name: "待办中心",
  version: "0.1.0",
  description: "待我审批、我发起的、已办结、抄送我的统一审批视图与委托交接",
  kind: "core",
  routes: [
    {
      id: "todos",
      path: "/todos",
      title: "待办中心",
      groupId: "business",
      order: 20,
      icon: Inbox,
    },
  ],
});
