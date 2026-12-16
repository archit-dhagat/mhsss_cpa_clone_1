import { notFound } from "next/navigation";
import { getSession } from "@/lib/session";
import { awardLetterData, loadScopedCase } from "@/lib/subsidy-server";
import { AwardLetter } from "@/components/subsidy/AwardLetter";

export default async function OfficerAwardLetterPage({ params }: { params: { id: string } }) {
  const session = (await getSession())!;
  const c = await loadScopedCase(session, params.id);
  if (!c) notFound();
  const data = await awardLetterData(c);
  if (!data) notFound();
  return <AwardLetter data={data} />;
}
