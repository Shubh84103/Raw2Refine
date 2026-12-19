"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, clearAuthToken } from "@/lib/apiClient";
import { getDashboardPathForRole, type Role } from "@/types/portal";
import { AppShell } from "@/components/shared/AppShell";

interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export function RoleGuard({
  requiredRole,
  children,
}: {
  requiredRole: Role;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    apiFetch("/api/auth/me")
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          clearAuthToken();
          router.replace("/login");
          return;
        }
        const data = await res.json();
        const loadedUser: AuthenticatedUser | null = data?.user ?? null;
        if (!loadedUser) {
          clearAuthToken();
          router.replace("/login");
          return;
        }
        if (loadedUser.role !== requiredRole) {
          router.replace(getDashboardPathForRole(loadedUser.role));
          return;
        }
        setUser(loadedUser);
        setChecking(false);
      })
      .catch(() => {
        if (active) router.replace("/login");
      });

    return () => {
      active = false;
    };
  }, [requiredRole, router]);

  if (checking || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-xs text-slate-500">
        Verifying session with API backend...
      </div>
    );
  }

  return <AppShell user={user}>{children}</AppShell>;
}
