"use client";

import { createContext, useCallback, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import { useBrand } from "@/core/brand/brand-provider";
import {
  CHANNELS_STORAGE_KEY,
  NOTIFICATIONS_STORAGE_KEY,
  TEMPLATES_STORAGE_KEY,
  initialChannels,
  initialNotifications,
  initialTemplates,
} from "@/core/notifications/notifications-domain";
import { useCurrentUser } from "@/core/user/user-provider";
import {
  ORG_DEPTS_STORAGE_KEY,
  ORG_MEMBERS_STORAGE_KEY,
  ORG_POSITIONS_STORAGE_KEY,
  initialDepartments,
  initialOrgMembers,
  initialPositions,
} from "@/features/settings/org-domain";
import { AUDIT_LOGS_STORAGE_KEY, initialAuditLogs } from "@/features/settings/audit-domain";
import {
  SYSTEM_API_KEYS_STORAGE_KEY,
  initialSystemApiKeys,
} from "@/features/settings/api-keys-domain";
import { initialReviews } from "@/features/reviews/fixtures";
import {
  TODO_DELEGATIONS_STORAGE_KEY,
  TODO_TASKS_STORAGE_KEY,
  initialDelegationRules,
  initialTodoTasks,
} from "@/features/todos/todos-domain";
import {
  SETUP_STATE_STORAGE_KEY,
  createDefaultSetupState,
  parseSetupState,
  resolveSeedMode,
} from "./setup-config";
import type { SeedMode, SetupInput, SetupState } from "./setup-config";

const ENV_SEED_MODE: SeedMode = resolveSeedMode(process.env.NEXT_PUBLIC_SEED_MODE);
const REVIEWS_STORAGE_KEY = "fde.demo.reviews.v1";

type SetupContextValue = {
  envSeedMode: SeedMode;
  activeMode: SeedMode;
  isDemo: boolean;
  isClean: boolean;
  initialized: boolean;
  setupState: SetupState;
  completeSetup: (input: SetupInput) => void;
};

const SetupContext = createContext<SetupContextValue | null>(null);

function writeJson(key: string, value: unknown) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function SetupProvider({ children }: { children: ReactNode }) {
  const { brand, updateBrand } = useBrand();
  const { profile, updateProfile } = useCurrentUser();
  const defaultState = useMemo(() => createDefaultSetupState(ENV_SEED_MODE), []);
  const parseWithEnv = useCallback((raw: string) => parseSetupState(raw, ENV_SEED_MODE), []);
  const [setupState, setSetupState] = useStoredValue(
    SETUP_STATE_STORAGE_KEY,
    defaultState,
    parseWithEnv,
  );

  const completeSetup = useCallback(
    (input: SetupInput) => {
      const now = new Date().toISOString();
      updateBrand({
        ...brand,
        tenantName: input.tenantName,
        tabTitle: input.tabTitle,
      });
      updateProfile({
        ...profile,
        name: input.adminName,
        department: input.rootDeptName,
        title: "系统管理员",
        email: input.adminEmail,
      });

      if (input.dataProfile === "clean") {
        const rootDeptId = "dept-root";
        writeJson(ORG_DEPTS_STORAGE_KEY, [
          { id: rootDeptId, name: input.rootDeptName, parentId: null, order: 10 },
        ]);
        writeJson(ORG_POSITIONS_STORAGE_KEY, []);
        writeJson(ORG_MEMBERS_STORAGE_KEY, [
          {
            id: "CT-ADMIN",
            name: input.adminName,
            email: input.adminEmail,
            phone: profile.phone,
            status: "active",
            directManagerId: null,
            memberships: [
              { departmentId: rootDeptId, positionId: null, isPrimary: true, isHead: true },
            ],
            updatedAt: now,
          },
        ]);
        writeJson(REVIEWS_STORAGE_KEY, []);
        writeJson(TODO_TASKS_STORAGE_KEY, []);
        writeJson(TODO_DELEGATIONS_STORAGE_KEY, []);
        writeJson(AUDIT_LOGS_STORAGE_KEY, []);
        writeJson(NOTIFICATIONS_STORAGE_KEY, []);
        writeJson(SYSTEM_API_KEYS_STORAGE_KEY, []);
        writeJson(
          CHANNELS_STORAGE_KEY,
          initialChannels.map((ch) => ({
            ...ch,
            enabled: ch.type === "in_app",
            endpoint: ch.type === "in_app" ? "内建消息中心" : "未配置",
            updatedAt: now,
          })),
        );
        writeJson(TEMPLATES_STORAGE_KEY, initialTemplates);
      } else {
        writeJson(ORG_DEPTS_STORAGE_KEY, initialDepartments);
        writeJson(ORG_POSITIONS_STORAGE_KEY, initialPositions);
        writeJson(ORG_MEMBERS_STORAGE_KEY, initialOrgMembers);
        writeJson(REVIEWS_STORAGE_KEY, initialReviews);
        writeJson(TODO_TASKS_STORAGE_KEY, initialTodoTasks);
        writeJson(TODO_DELEGATIONS_STORAGE_KEY, initialDelegationRules);
        writeJson(AUDIT_LOGS_STORAGE_KEY, initialAuditLogs);
        writeJson(NOTIFICATIONS_STORAGE_KEY, initialNotifications);
        writeJson(SYSTEM_API_KEYS_STORAGE_KEY, initialSystemApiKeys);
        writeJson(CHANNELS_STORAGE_KEY, initialChannels);
        writeJson(TEMPLATES_STORAGE_KEY, initialTemplates);
      }

      setSetupState({
        initialized: true,
        mode: input.dataProfile,
        initializedAt: now,
        rootDeptName: input.rootDeptName,
      });
    },
    [brand, profile, updateBrand, updateProfile, setSetupState],
  );

  const activeMode = setupState.mode;
  const value = useMemo<SetupContextValue>(
    () => ({
      envSeedMode: ENV_SEED_MODE,
      activeMode,
      isDemo: activeMode === "demo",
      isClean: activeMode === "clean",
      initialized: setupState.initialized,
      setupState,
      completeSetup,
    }),
    [activeMode, setupState, completeSetup],
  );

  return <SetupContext.Provider value={value}>{children}</SetupContext.Provider>;
}

export function useSetup(): SetupContextValue {
  const ctx = useContext(SetupContext);
  if (!ctx) {
    throw new Error("useSetup must be used within SetupProvider");
  }
  return ctx;
}
