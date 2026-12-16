import { Eye } from "lucide-react";
import { InfoTip } from "@/components/ui/InfoTip";

export function ViewOnlyBanner() {
  return (
    <div role="note" className="flex items-center gap-3 rounded-lg border border-gold-200 bg-gold-50 px-4 py-3 text-base font-medium text-gold-700">
      <Eye className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="flex-1">View only in this demo. All cases are fictional.</span>
      <InfoTip label="About this view" align="end">
        Child protection intake and case work are not part of this demo. These sample cases show how a regional dashboard could look.
      </InfoTip>
    </div>
  );
}
