import { redirect } from "next/navigation";

// Old CAPS path, kept as a redirect.
export default function Page({ params }: { params: { id: string } }) {
  redirect(`/parent/subsidy/${encodeURIComponent(params.id)}`);
}
