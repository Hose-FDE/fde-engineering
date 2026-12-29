"use client";

import { createRoot } from "react-dom/client";
import NotFound from "@/app/not-found";
import { AppShell } from "@/components/app-shell";
import { AppProviders } from "@/core/app-providers";
import { ComponentCatalog } from "@/examples/catalog/component-catalog";
import { StandardsView } from "@/examples/catalog/standards-view";
import { ReviewWorkbench } from "@/examples/reviews/review-workbench";
import { TodoCenter } from "@/examples/todos/todo-center";
import { ExtensionsCenter } from "@/features/extensions/extensions-center";
import { PersonalSettings } from "@/features/me/personal-settings";
import { ApiKeysSettings } from "@/features/settings/api-keys-settings";
import { AuditSettings } from "@/features/settings/audit-settings";
import { BrandingSettings } from "@/features/settings/branding-settings";
import { NotificationsSettings } from "@/features/settings/notifications-settings";
import { OrgSettings } from "@/features/settings/org-settings";
import { SetupWizard } from "@/features/setup/setup-wizard";
import { navigateOffline, usePathname } from "./offline-router";

function installEmbeddedAssets(): void {
  const el = document.getElementById("fde-offline-assets");
  if (!el?.textContent) return;
  try {
    const parsed: unknown = JSON.parse(el.textContent);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      window.__FDE_OFFLINE_ASSETS__ = parsed as Record<string, string>;
    }
  } catch {
    /* ignore malformed embedded asset payload */
  }
}

function installSafeStorageFallback(): void {
  try {
    const probeKey = "__fde_storage_probe__";
    window.localStorage.setItem(probeKey, "1");
    window.localStorage.removeItem(probeKey);
    return;
  } catch {
    /* localStorage blocked in strict sandbox; fall back to in-memory map */
  }
  const memory = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return memory.size;
    },
    clear() {
      memory.clear();
    },
    getItem(key: string) {
      return memory.has(key) ? (memory.get(key) ?? null) : null;
    },
    key(index: number) {
      return [...memory.keys()][index] ?? null;
    },
    removeItem(key: string) {
      memory.delete(key);
    },
    setItem(key: string, value: string) {
      memory.set(key, String(value));
    },
  };
  try {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: mockStorage,
    });
  } catch {
    /* keep native getter if non-configurable */
  }
}

function installSafeHistoryWrapper(): void {
  const rawPush = window.history.pushState.bind(window.history);
  const rawReplace = window.history.replaceState.bind(window.history);
  window.history.pushState = (data, unused, url) => {
    try {
      rawPush(data, unused, url);
    } catch {
      /* ignore SecurityError in restricted file:// contexts */
    }
  };
  window.history.replaceState = (data, unused, url) => {
    try {
      rawReplace(data, unused, url);
    } catch {
      /* ignore SecurityError in restricted file:// contexts */
    }
  };
}

function installOfflineFetchShim(): void {
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const rawUrl =
      typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    if (rawUrl.startsWith("/api/health")) {
      const payload = {
        ok: true,
        data: {
          status: "ready",
          service: "fde-starter",
          checks: { env: { ok: true } },
        },
        requestId: "offline-demo-preview",
      };
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: {
          "content-type": "application/json",
          "cache-control": "no-store",
          "x-request-id": "offline-demo-preview",
        },
      });
    }
    return nativeFetch(input, init);
  };
}

function OfflineRouteView() {
  const pathname = usePathname();
  switch (pathname) {
    case "/reviews":
      return <ReviewWorkbench />;
    case "/todos":
      return <TodoCenter />;
    case "/settings/org":
      return <OrgSettings />;
    case "/settings/branding":
      return <BrandingSettings />;
    case "/settings/notifications":
      return <NotificationsSettings />;
    case "/settings/api-keys":
      return <ApiKeysSettings />;
    case "/settings/audit":
      return <AuditSettings />;
    case "/extensions":
      return <ExtensionsCenter />;
    case "/components":
      return <ComponentCatalog />;
    case "/standards":
      return <StandardsView />;
    case "/me":
      return <PersonalSettings />;
    case "/setup":
      return <SetupWizard />;
    default:
      return <NotFound />;
  }
}

function OfflineApp() {
  return (
    <AppProviders>
      <AppShell>
        <OfflineRouteView />
      </AppShell>
    </AppProviders>
  );
}

installEmbeddedAssets();
installSafeStorageFallback();
installSafeHistoryWrapper();
installOfflineFetchShim();

if (!window.location.hash) {
  navigateOffline("/reviews", { replace: true });
}

const container = document.getElementById("fde-app-root");
if (container) {
  createRoot(container).render(<OfflineApp />);
}
