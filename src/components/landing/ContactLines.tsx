import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { confirmed, type ContactPoint } from "@/components/brand/site-content";
import { CopyButton } from "@/components/ui/copy-button";

/** True when the CPA has supplied at least one detail for this contact point. */
export function hasAnyContact(c: ContactPoint | null | undefined): c is ContactPoint {
  return Boolean(c && (confirmed(c.address) || confirmed(c.phone) || confirmed(c.email) || confirmed(c.hours)));
}

/** Address, phone, email and opening hours; each line renders only when supplied. */
export function ContactLines({ contact, large = false }: { contact: ContactPoint; large?: boolean }) {
  const address = confirmed(contact.address);
  const phone = confirmed(contact.phone);
  const email = confirmed(contact.email);
  const hours = confirmed(contact.hours);
  const text = large ? "text-lg" : "text-base";
  const row = `flex min-h-[3rem] items-start gap-3 py-2 ${text} text-foreground`;
  const icon = "mt-0.5 h-5 w-5 shrink-0 text-brand-700";

  return (
    <ul className="flex flex-col">
      {address && (
        <li className={row}>
          <MapPin className={icon} aria-hidden="true" />
          <span className="whitespace-pre-line">
            <span className="sr-only">Address: </span>
            {address}
          </span>
        </li>
      )}
      {phone && (
        <li className={row}>
          <Phone className={icon} aria-hidden="true" />
          <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="underline underline-offset-4 hover:no-underline">
            <span className="sr-only">Phone: </span>
            {phone}
          </a>
        </li>
      )}
      {email && (
        <li className={row.replace("items-start", "items-center")}>
          <Mail className={icon.replace("mt-0.5 ", "")} aria-hidden="true" />
          <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <a href={`mailto:${email}`} className="break-all underline underline-offset-4 hover:no-underline">
              <span className="sr-only">Email: </span>
              {email}
            </a>
            <CopyButton value={email} />
          </span>
        </li>
      )}
      {hours && (
        <li className={row}>
          <Clock className={icon} aria-hidden="true" />
          <span className="whitespace-pre-line">
            <span className="sr-only">Opening hours: </span>
            {hours}
          </span>
        </li>
      )}
    </ul>
  );
}
