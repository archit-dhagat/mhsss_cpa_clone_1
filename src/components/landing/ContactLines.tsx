import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { confirmed, type ContactPoint } from "@/components/brand/site-content";
import { CopyButton } from "@/components/ui/copy-button";
import { telHref } from "@/lib/phone";

/** True when the CPA has supplied at least one detail for this contact point. */
export function hasAnyContact(c: ContactPoint | null | undefined): c is ContactPoint {
  return Boolean(c && (confirmed(c.address) || c.phones.length > 0 || c.emails.length > 0 || confirmed(c.hours)));
}

/** Address, phone, email and opening hours; each line renders only when supplied. */
export function ContactLines({ contact, large = false }: { contact: ContactPoint; large?: boolean }) {
  const address = confirmed(contact.address);
  const phones = contact.phones;
  const emails = contact.emails;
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
      {phones.length > 0 && (
        <li className={row}>
          <Phone className={icon} aria-hidden="true" />
          <span className="tabular flex flex-wrap gap-x-2">
            <span className="sr-only">Phone: </span>
            {phones.map((phone, i) => (
              <span key={phone} className="whitespace-nowrap">
                <a href={telHref(phone)} className="underline underline-offset-4 hover:no-underline">
                  {phone}
                </a>
                {i < phones.length - 1 && <span aria-hidden="true" className="text-muted"> /</span>}
              </span>
            ))}
          </span>
        </li>
      )}
      {emails.map((email) => (
        <li key={email} className={row.replace("items-start", "items-center")}>
          <Mail className={icon.replace("mt-0.5 ", "")} aria-hidden="true" />
          <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
            <a href={`mailto:${email}`} className="min-w-0 break-words underline underline-offset-4 hover:no-underline">
              <span className="sr-only">Email: </span>
              {email.split("@")[0]}
              <wbr />@{email.split("@")[1]}
            </a>
            <CopyButton value={email} iconOnly ariaLabel={`Copy email address ${email}`} />
          </span>
        </li>
      ))}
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
