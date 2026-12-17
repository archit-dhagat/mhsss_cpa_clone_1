import { PageLoader } from "@/components/ui/PageLoader";

/** Shown while any page is loading. The portal areas re-export this inside their own layout. */
export default function Loading() {
  return <PageLoader className="min-h-[60vh] px-4 py-16" />;
}
