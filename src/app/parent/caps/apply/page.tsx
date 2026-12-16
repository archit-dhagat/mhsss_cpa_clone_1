import { redirect } from "next/navigation";

// Old CAPS path, kept as a redirect.
export default function Page() {
  redirect("/parent/subsidy/apply");
}
