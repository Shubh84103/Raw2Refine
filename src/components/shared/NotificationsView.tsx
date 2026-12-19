"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, ExternalLink } from "lucide-react";
import { Card, CardHeader, EmptyState } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  type: string;
  link?: string | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationsView() {
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const res = await apiFetch("/api/notifications");
    if (res.ok) {
      const data = await res.json();
      setNotifications(data.notifications ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function markRead(id?: string) {
    await apiFetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(id ? { id } : { markAll: true }),
    });
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Notifications</h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Real-time cross-stakeholder alerts for assessments, badges,
            workshops, and application updates.
          </p>
        </div>
        {notifications.some((n) => !n.isRead) ? (
          <button
            type="button"
            onClick={() => markRead()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CheckCheck className="h-4 w-4 text-blue-600" />
            Mark All Read
          </button>
        ) : null}
      </div>

      <Card>
        <CardHeader title="Activity & Alert Feed" />
        <div className="divide-y divide-slate-100">
          {loading ? (
            <p className="p-6 text-xs text-slate-500">
              Loading notifications...
            </p>
          ) : notifications.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Bell className="h-5 w-5" />}
                title="All caught up"
                description="You have no notifications right now."
              />
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`flex flex-wrap items-start justify-between gap-3 px-5 py-4 ${
                  !n.isRead ? "bg-blue-50/30" : ""
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!n.isRead ? (
                      <span className="h-2 w-2 rounded-full bg-blue-600" />
                    ) : null}
                    <p className="text-sm font-medium text-slate-900">
                      {n.title}
                    </p>
                    <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      {n.type}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{n.message}</p>
                  <p className="text-[11px] text-slate-400">
                    {formatDate(n.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {n.link ? (
                    <Link
                      href={n.link}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </Link>
                  ) : null}
                  {!n.isRead ? (
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
                    >
                      Mark read
                    </button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
