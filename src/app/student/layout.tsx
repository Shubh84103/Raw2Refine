import { RoleGuard } from "@/components/auth/RoleGuard";

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard requiredRole="STUDENT">{children}</RoleGuard>;
}
