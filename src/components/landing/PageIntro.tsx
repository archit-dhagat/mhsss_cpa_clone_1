import type { PhotoSource } from "@/components/ui/photo";
import { Photo } from "@/components/ui/photo";
import { WaveDivider } from "@/components/ui/WaveDivider";

/** Pale green intro band for the public agency pages: title, one short line, optional photograph. */
export function PageIntro({
  id,
  title,
  line,
  photo,
}: {
  id: string;
  title: string;
  line?: string;
  photo?: PhotoSource;
}) {
  return (
    <>
      <div className="bg-brand-50">
        <section
          aria-labelledby={id}
          className={`mx-auto grid w-full max-w-page grid-cols-1 items-center gap-x-12 gap-y-8 px-4 py-8 sm:px-6 sm:py-12 lg:px-8 ${
            photo ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]" : ""
          }`}
        >
          <div className="min-w-0">
            <h1 id={id} className="max-w-xl text-display" style={{ fontVariationSettings: '"wght" 540' }}>
              {title}
            </h1>
            {line && <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-700 sm:text-xl">{line}</p>}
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
