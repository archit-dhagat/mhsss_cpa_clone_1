import { permanentRedirect } from "next/navigation";

/* The checklist is now an article. Old links and printed QR codes still work. */
export default function SafeDayCareRedirect() {
  permanentRedirect("/articles/safe-day-care-checklist");
}
