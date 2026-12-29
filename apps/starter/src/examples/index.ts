"use client";

import type { FeatureModuleDefinition } from "@/core/extensions/types";
import type { SeedMode } from "@/core/setup/setup-config";
import { componentsModule, standardsModule } from "./catalog/resources-modules";
import { initialReviews } from "./reviews/fixtures";
import {
  reviewApprovalExtension,
  reviewCommentsExtension,
  reviewExportExtension,
  reviewsModule,
} from "./reviews/module";
import { todosModule } from "./todos/module";
import {
  TODO_DELEGATIONS_STORAGE_KEY,
  TODO_TASKS_STORAGE_KEY,
  initialDelegationRules,
  initialTodoTasks,
} from "./todos/todos-domain";

const REVIEWS_STORAGE_KEY = "fde.demo.reviews.v1";

export const EXAMPLE_BUSINESS_MODULES: readonly FeatureModuleDefinition[] = [
  reviewsModule,
  todosModule,
  reviewApprovalExtension,
  reviewCommentsExtension,
  reviewExportExtension,
];

export const EXAMPLE_RESOURCE_MODULES: readonly FeatureModuleDefinition[] = [
  componentsModule,
  standardsModule,
];

export function applyExampleSeed(mode: SeedMode): void {
  if (mode === "clean") {
    window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify([]));
    window.localStorage.setItem(TODO_TASKS_STORAGE_KEY, JSON.stringify([]));
    window.localStorage.setItem(TODO_DELEGATIONS_STORAGE_KEY, JSON.stringify([]));
    return;
  }
  window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(initialReviews));
  window.localStorage.setItem(TODO_TASKS_STORAGE_KEY, JSON.stringify(initialTodoTasks));
  window.localStorage.setItem(TODO_DELEGATIONS_STORAGE_KEY, JSON.stringify(initialDelegationRules));
}
