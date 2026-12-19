import { RoleGuard } from "@/components/auth/RoleGuard";

export default function FacultyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard requiredRole="FACULTY">{children}</RoleGuard>;
}
