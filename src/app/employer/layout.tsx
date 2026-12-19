import { RoleGuard } from "@/components/auth/RoleGuard";

export default function EmployerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard requiredRole="EMPLOYER">{children}</RoleGuard>;
}
