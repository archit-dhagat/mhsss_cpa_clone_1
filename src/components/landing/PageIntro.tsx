import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { PhotoSource } from "@/components/ui/photo";
import { Photo } from "@/components/ui/photo";
import { WaveDivider } from "@/components/ui/WaveDivider";
import { CONTAINER, PAGE_TITLE, SECTION_Y } from "./Section";

/**
 * Pale green intro band for the public pages: the page h1, one short line,
 * an optional photograph, an optional back link above the title and optional
 * content (e.g. a search form) below it.
 */
export function PageIntro({
  id,
  title,
  line,
  photo,
  back,
  children,
}: {
  id: string;
  title: ReactNode;
  line?: string;
  photo?: PhotoSource;
  back?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <>
      <div className="bg-brand-50">
        <section
          aria-labelledby={id}
          className={`${CONTAINER} ${SECTION_Y} grid grid-cols-1 items-center gap-x-12 gap-y-8 ${
            photo ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" : ""
          }`}
        >
          <div className="min-w-0">
            {back && (
              <Link
                href={back.href}
                className="-ml-2 mb-3 inline-flex min-h-[3rem] items-center gap-1 rounded-md px-2 text-base font-medium text-brand-700 hover:underline"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                {back.label}
              </Link>
            )}
            <h1 id={id} className={PAGE_TITLE}>
              {title}
            </h1>
            {line && <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-700 sm:text-xl">{line}</p>}
            {children}
          </div>
          {photo && (
            <Photo
              photo={photo}
              priority
              sizes="(min-width: 1500px) 760px, (min-width: 1024px) 50vw, 100vw"
              className="aspect-[3/2] w-full rounded-2xl"
            />
          )}
        </section>
      </div>
      <WaveDivider from="--brand-50" to="--background" flip />
    </>
  );
}
