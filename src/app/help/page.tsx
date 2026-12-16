import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BookOpen, FileText, Phone, Mail } from "lucide-react";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";

export default async function HelpPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <AppShell
      session={session}
      brandLine="Provider Portal"
      nav={[
        { href: "/applicant", label: "Dashboard" },
        { href: "/applicant/apply", label: "New application" },
        { href: "/help", label: "Help & resources" },
      ]}
    >
      <h1 className="text-3xl font-bold mb-1">Help & resources</h1>
      <p className="text-slate-600 mb-6">
        Everything you need to get from intake to issuance.
      </p>

      <div className="grid grid-cols-2 gap-4">
        <Card icon={<BookOpen className="h-5 w-5" />} title="Rules & regulations" body="Read the rules that apply to your license type before you apply." />
        <Card icon={<FileText className="h-5 w-5" />} title="Document checklist" body="Identity, training, credentials, plans, and external approvals." />
        <Card icon={<Phone className="h-5 w-5" />} title="Talk to a CCR&R" body="Your regional Child Care Resource & Referral agency offers free pre-application support." />
        <Card icon={<Mail className="h-5 w-5" />} title="Contact a consultant" body="Once your application is submitted, your regional consultant will be in touch within 5 business days." />
      </div>
    </AppShell>
  );
}

function Card({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="card card-body">
      <div className="text-navy-900 mb-2">{icon}</div>
      <div className="font-bold text-navy-900">{title}</div>
      <div className="text-sm text-slate-600 mt-1">{body}</div>
      <Link href="#" className="inline-flex items-center gap-1 text-sm font-semibold text-accent-500 mt-3">
        Learn more <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}
