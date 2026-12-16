import Link from "next/link";
import { ArrowRight, BookOpen, FileText, Phone, Mail } from "lucide-react";

export default function ParentHelpPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold mb-1">Help & resources</h1>
      <p className="text-slate-600 mb-6">Common questions and where to get support.</p>

      <div className="grid grid-cols-2 gap-4">
        <Card icon={<BookOpen className="h-5 w-5" />} title="What is the family subsidy?" body="A program that helps eligible families pay for licensed child care while parents work, study, or train." />
        <Card icon={<FileText className="h-5 w-5" />} title="What documents do I need?" body="Proof of income, activity (employer letter or school enrollment), citizenship/immigration, and child immunization records." />
        <Card icon={<Phone className="h-5 w-5" />} title="Speak to a case manager" body="Once your application is submitted, a case manager will reach out within 30 days." />
        <Card icon={<Mail className="h-5 w-5" />} title="Find a quality provider" body="Use our public directory to search licensed providers — centre-of-excellence status and subsidy acceptance shown on every listing." />
      </div>
    </div>
  );
}

function Card({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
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
