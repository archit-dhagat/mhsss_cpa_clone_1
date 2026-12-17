import { Eye } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";

/**
 * Demo only: uploads store just the file name, not the file, so every "View"
 * opens the same watermarked sample PDF. Point this at real file storage
 * (e.g. /api/documents/<id>/file) once uploads keep their bytes.
 */
export const SAMPLE_DOCUMENT_URL = "/samples/sample-document.pdf";

export function ViewDocumentButton({
  name,
  variant = "secondary",
  size = "sm",
  className,
}: {
  /** Document name, used for the accessible label ("View <name>"). */
  name: string;
  variant?: "secondary" | "ghost";
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <a
      href={SAMPLE_DOCUMENT_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`View ${name}`}
      className={cn(buttonVariants({ variant, size }), className)}
    >
      <Eye aria-hidden="true" />
      View
    </a>
  );
}
