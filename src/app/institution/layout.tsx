import { RoleGuard } from "@/components/auth/RoleGuard";

export default function InstitutionLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <RoleGuard requiredRole="INSTITUTION">{children}</RoleGuard>;
}
