import { CapsApplyWizard } from "./CapsApplyWizard";

export default function CapsApplyPage() {
  return (
    <div>
      <h1 className="text-3xl font-bold mb-1">Apply for family child-care subsidy</h1>
      <p className="text-slate-600 mb-6">
        The Child & Family Subsidy (CFS) helps eligible families pay for licensed child care.
        We&apos;ll determine eligibility based on income, household size, and activity (work, school,
        or training).
      </p>
      <CapsApplyWizard />
    </div>
  );
}
