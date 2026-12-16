import { redirect } from "next/navigation";

// The multi-state tenants page does not apply to Guyana (one agency).
export default function TenantsPage() {
  redirect("/admin/regions");
}
