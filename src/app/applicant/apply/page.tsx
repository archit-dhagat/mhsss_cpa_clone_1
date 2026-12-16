import { ApplyWizard } from "./ApplyWizard";

export default function ApplyPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold mb-1">New application</h1>
      <p className="text-slate-600 mb-6">
        Tell us about your facility. You can save and return at any time.
      </p>
      <ApplyWizard />
    </div>
  );
}
