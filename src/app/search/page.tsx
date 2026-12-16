import Link from "next/link";
import { Shield, Search as SearchIcon, MapPin, Users, Calendar, ArrowRight, Star, HandCoins } from "lucide-react";
import { prisma } from "@/lib/db";
import { GenericBadge } from "@/components/StatusBadge";
import { fmtDate } from "@/lib/format";

export default async function PublicSearch({
  searchParams,
}: {
  searchParams: { q?: string; type?: string; county?: string };
}) {
  const q = searchParams.q?.trim() ?? "";
  const type = searchParams.type;
  const county = searchParams.county;

  const where: any = { status: "ACTIVE" };
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { city: { contains: q } },
      { county: { contains: q } },
      { zip: { contains: q } },
    ];
  }
  if (type) where.licenseType = type;
  if (county) where.county = county;

  const facilities = await prisma.facility.findMany({
    where,
    orderBy: { name: "asc" },
    include: {
      licenses: { where: { status: "ACTIVE" }, orderBy: { issuedAt: "desc" }, take: 1 },
    },
    take: 100,
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-navy-900 text-white">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-accent-500" />
            <div>
              <div className="text-lg font-bold">Aegis</div>
              <div className="text-xs text-navy-200 -mt-0.5">Public Provider Directory</div>
            </div>
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/public/state-quality" className="text-navy-100 hover:text-white">State quality snapshot</Link>
            <Link href="/login" className="text-navy-100 hover:text-white">Sign in</Link>
          </div>
        </div>
      </header>

      <section className="bg-gradient-to-b from-navy-900 to-navy-800 text-white py-10">
        <div className="max-w-6xl mx-auto px-6">
          <h1 className="text-3xl font-bold">Find a licensed child care provider</h1>
          <p className="text-navy-200 mt-1 mb-5">
            Search active licenses by name, city, county, or ZIP code. License & inspection
            information is updated in real time.
          </p>
          <form className="flex gap-2 max-w-3xl" action="/search">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                name="q"
                defaultValue={q}
                className="w-full pl-9 pr-3 py-2.5 rounded-md text-slate-800 bg-white"
                placeholder="Provider name, city, county, or ZIP"
              />
            </div>
            <select
              name="type"
              defaultValue={type ?? ""}
              className="px-3 py-2.5 rounded-md text-slate-800 bg-white"
            >
              <option value="">All types</option>
              <option value="CCLC">Centers (CCLC)</option>
              <option value="FCCLH">Family homes (FCCLH)</option>
            </select>
            <button type="submit" className="btn-accent">Search</button>
          </form>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-4">
          <div className="text-sm text-slate-600">
            {facilities.length} provider{facilities.length === 1 ? "" : "s"} found
            {q && ` matching "${q}"`}
          </div>
        </div>

        {facilities.length === 0 ? (
          <div className="card card-body text-center text-slate-500 py-12">
            No active providers match your search. Try a broader query.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {facilities.map((f) => (
              <Link
                key={f.id}
                href={`/search/${f.id}`}
                className="card card-body hover:border-accent-500 transition group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-navy-900">{f.name}</h3>
                    <div className="text-sm text-slate-600 mt-0.5 flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {f.addressLine1}, {f.city}, {f.state} {f.zip}
                    </div>
                    <div className="mt-2 flex items-center gap-2 flex-wrap">
                      {f.qrStarLevel != null && f.qrStarLevel > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-accent-500">
                          {Array.from({ length: f.qrStarLevel }).map((_, i) => (
                            <Star key={i} className="h-3.5 w-3.5 fill-current" />
                          ))}
                          <span className="text-[11px] text-slate-600 ml-1">Quality Rated</span>
                        </span>
                      )}
                      {f.acceptsCaps && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full px-2 py-0.5">
                          <HandCoins className="h-3 w-3" /> Accepts subsidy
                        </span>
                      )}
                    </div>
                  </div>
                  <GenericBadge tone="success">{f.licenseType}</GenericBadge>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
                  <div>
                    <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                      Capacity
                    </div>
                    <div className="font-bold text-navy-900 inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {f.capacity}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                      License #
                    </div>
                    <div className="font-mono text-xs text-slate-700">
                      {f.licenses[0]?.licenseNumber ?? "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs uppercase tracking-wider text-slate-500 font-semibold">
                      Issued
                    </div>
                    <div className="text-slate-700 inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {fmtDate(f.licenses[0]?.issuedAt)}
                    </div>
                  </div>
                </div>

                <div className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-accent-500">
                  Details <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        Aegis Public Provider Directory
      </footer>
    </div>
  );
}
