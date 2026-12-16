import { redirect } from "next/navigation";

// Old URL: assessments now live under /inspector/assessments.
export default function OldAssessmentUrl({ params }: { params: { id: string } }) {
  redirect(`/inspector/assessments/${params.id}`);
}
