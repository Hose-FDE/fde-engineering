"use client";

import { componentsModule, standardsModule } from "@/components/resources-modules";
import { shellCoreModule } from "@/core/shell-extensions";
import { extensionsCenterModule } from "@/features/extensions/module";
import {
  reviewApprovalExtension,
  reviewCommentsExtension,
  reviewExportExtension,
  reviewsModule,
} from "@/features/reviews/module";
import { settingsModule } from "@/features/settings/module";
import { todosModule } from "@/features/todos/module";
import type { FeatureModuleDefinition } from "./types";

/**
 * 应用内建模块与可选扩展清单。
 * 新增业务模块时在此处注册即可自动接入侧栏导航、面包屑与扩展插槽。
 */
export const BUILTIN_MODULES: readonly FeatureModuleDefinition[] = [
  shellCoreModule,
  reviewsModule,
  todosModule,
  reviewApprovalExtension,
  reviewCommentsExtension,
  reviewExportExtension,
  settingsModule,
  extensionsCenterModule,
  componentsModule,
  standardsModule,
];
