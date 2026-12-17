import Link from "next/link";
import { UserPlus, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { STAFF_ROLES, isStaffRole, isUserStatus } from "@/lib/staff-users";
import { UsersTable, type StaffRow } from "./UsersTable";

export const dynamic = "force-dynamic";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: { role?: string; status?: string; invited?: string };
}) {
  const session = await getSession();
  const users = await prisma.user.findMany({
    where: { role: { in: [...STAFF_ROLES] } },
    orderBy: [{ name: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      status: true,
      invitedAt: true,
      coverageRegions: { select: { id: true }, orderBy: { number: "asc" } },
    },
  });

  const rows: StaffRow[] = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: isStaffRole(u.role) ? u.role : "REGULATOR",
    status: isUserStatus(u.status) ? u.status : "ACTIVE",
    regionIds: u.coverageRegions.map((r) => r.id),
  }));

  const invited = searchParams.invited ? rows.find((r) => r.id === searchParams.invited && r.status === "INVITED") : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Users</h1>
        <Link href="/admin/users/invite" className="btn-primary">
          <UserPlus className="h-[1.125rem] w-[1.125rem]" aria-hidden="true" />
          Invite user
        </Link>
      </div>
      {invited && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-base font-medium text-success-700"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          Invite sent to {invited.email}
        </p>
      )}
      <UsersTable
        rows={rows}
        currentUserId={session?.userId ?? ""}
        initialRole={isStaffRole(searchParams.role) ? searchParams.role : "all"}
        initialStatus={isUserStatus(searchParams.status) ? searchParams.status : "all"}
        highlightId={invited?.id}
      />
    </div>
  );
}
