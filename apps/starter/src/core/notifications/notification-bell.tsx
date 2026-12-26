"use client";

import Link from "next/link";
import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@fde/ui/components/popover";
import { Bell, CheckCheck, Settings } from "lucide-react";
import { Badge } from "@fde/ui/components/badge";
import { Button } from "@fde/ui/components/button";
import { DateTimeText } from "@fde/ui/components/date-time-text";
import { Tabs, TabsList, TabsTrigger } from "@fde/ui/components/tabs";
import { useStoredValue } from "@fde/ui/lib/use-stored-value";
import { useSetup } from "@/core/setup/setup-provider";
import { cn } from "@fde/ui/lib/utils";
import {
  NOTIFICATION_CATEGORY_META,
  NOTIFICATIONS_STORAGE_KEY,
  countUnread,
  filterNotifications,
  initialNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  parseNotifications,
} from "./notifications-domain";

const EMPTY_NOTIFS: ReturnType<typeof parseNotifications> = [];

export function NotificationBellAction() {
  const { isDemo } = useSetup();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"unread" | "all">("unread");
  const [items, setItems] = useStoredValue(
    NOTIFICATIONS_STORAGE_KEY,
    isDemo ? initialNotifications : EMPTY_NOTIFS,
    parseNotifications,
  );

  const unreadCount = countUnread(items);
  const visible = filterNotifications(items, tab);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label={unreadCount > 0 ? `消息通知（${unreadCount} 条未读）` : "消息通知"}
          className="relative size-8"
        >
          <Bell className="size-4" />
          {unreadCount > 0 && (
            <span
              data-testid="notification-unread-badge"
              className="absolute -top-1.5 -right-1.5 flex min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] leading-4 font-semibold text-white tabular-nums"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[360px] max-w-[calc(100vw-1.5rem)] p-0"
      >
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">消息通知</h2>
            {unreadCount > 0 && (
              <Badge variant="secondary" className="text-[11px] tabular-nums">
                {unreadCount} 未读
              </Badge>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
            disabled={unreadCount === 0}
            onClick={() => setItems((prev) => markAllNotificationsRead(prev))}
          >
            <CheckCheck className="size-3.5" />
            全部已读
          </Button>
        </div>

        <div className="border-b px-4 py-2">
          <Tabs value={tab} onValueChange={(v) => setTab(v as "unread" | "all")}>
            <TabsList className="h-8 w-full">
              <TabsTrigger value="unread" className="flex-1 text-xs">
                未读（{unreadCount}）
              </TabsTrigger>
              <TabsTrigger value="all" className="flex-1 text-xs">
                全部（{items.length}）
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="max-h-80 overflow-y-auto">
          {visible.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-muted-foreground">
              {tab === "unread" ? "当前没有未读消息" : "暂无站内通知"}
            </div>
          ) : (
            <ul aria-label="站内通知列表" className="divide-y">
              {visible.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setItems((prev) => markNotificationRead(prev, item.id))}
                    className={cn(
                      "flex w-full flex-col gap-1 px-4 py-3 text-left transition-colors hover:bg-muted/60",
                      !item.read && "bg-primary/5",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        {!item.read && (
                          <span
                            aria-hidden="true"
                            className="size-1.5 shrink-0 rounded-full bg-primary"
                          />
                        )}
                        <span className="truncate text-xs font-semibold text-foreground">
                          {item.title}
                        </span>
                      </div>
                      <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                        {NOTIFICATION_CATEGORY_META[item.category].label}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-xs leading-5 text-muted-foreground">
                      {item.body}
                    </p>
                    <span className="text-[11px] text-muted-foreground/80">
                      <DateTimeText value={item.createdAt} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t bg-muted/20 px-4 py-2.5">
          <Link
            href="/todos"
            onClick={() => setOpen(false)}
            className="text-xs font-medium text-primary hover:underline"
          >
            前往待办中心
          </Link>
          <Link
            href="/settings/notifications"
            onClick={() => setOpen(false)}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            <Settings className="size-3.5" />
            通知设置
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
