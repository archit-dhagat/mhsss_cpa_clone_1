import { redirect } from "next/navigation";

// Licences now show on the Centres page, one row per centre.
export default function LicencesPage() {
  redirect("/regulator/facilities");
}
