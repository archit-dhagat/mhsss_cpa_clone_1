import Link from "next/link";
import {
  Shield,
  Search,
  Building2,
  ArrowRight,
  Users,
  ClipboardCheck,
  Sparkles,
} from "lucide-react";

export default function Landing() {
  return (
    // Page is at least one screen tall, but content compresses so it fits a
    // 14" laptop (~720-900px tall) without overflowing.  On narrower viewports
    // sections stack and the page scrolls naturally.
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-navy-950 via-navy-900 to-navy-800">
      {/* Top */}
      <header className="px-4 sm:px-6 lg:px-8 py-3 lg:py-4 max-w-7xl mx-auto w-full flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 text-white">
          <Shield className="h-6 w-6 lg:h-7 lg:w-7 text-accent-500" />
          <div>
            <div className="text-lg lg:text-xl font-bold leading-none">Aegis</div>
            <div className="text-[10px] lg:text-xs text-navy-200 -mt-0.5">
              Child Care Licensing Platform
            </div>
          </div>
        </Link>
        <nav className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm">
          <Link href="/search" className="text-navy-100 hover:text-white hidden sm:inline">
            Find a provider
          </Link>
          <Link href="/login" className="text-navy-100 hover:text-white">
            Sign in
          </Link>
          <Link href="/register" className="btn-accent !py-1.5 !px-3 text-xs sm:text-sm">
            Create account
          </Link>
        </nav>
      </header>

      {/* Main fills remaining height and centers content vertically on tall screens */}
      <main className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full py-6 lg:py-8 gap-6 lg:gap-8">
        {/* Hero — slimmer, two-column from md+ to save vertical space */}
        <section className="grid lg:grid-cols-5 gap-6 items-start">
          <div className="lg:col-span-3">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-accent-500/10 border border-accent-500/30 text-accent-500 text-[10px] sm:text-xs font-semibold uppercase tracking-wider mb-3 lg:mb-4">
              Multi-tenant · NIEER-aligned · Audit-ready
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight leading-[1.1]">
              One platform.<br />
              <span className="text-accent-500">Every state. Every stakeholder.</span>
            </h1>
            <p className="mt-3 lg:mt-4 text-sm sm:text-base lg:text-lg text-navy-100 leading-relaxed max-w-2xl">
              A configurable operating system for child care regulation —
              licensing, inspections, background checks, subsidy administration, Pre-K, Quality
              Rated, and federal reporting in one stack.
            </p>
          </div>

          {/* Feature pills (compact on right) */}
          <div className="lg:col-span-2 grid grid-cols-2 gap-2">
            <FeaturePill icon={<Building2 className="h-3.5 w-3.5" />} text="Licensing pipeline" />
            <FeaturePill icon={<ClipboardCheck className="h-3.5 w-3.5" />} text="Inspections" />
            <FeaturePill icon={<Users className="h-3.5 w-3.5" />} text="Family subsidy" />
            <FeaturePill icon={<Shield className="h-3.5 w-3.5" />} text="Background checks" />
            <FeaturePill icon={<Sparkles className="h-3.5 w-3.5" />} text="Quality Rated" />
            <FeaturePill icon={<Search className="h-3.5 w-3.5" />} text="Public directory" />
          </div>
        </section>

        {/* Four persona cards */}
        <section>
          <h2 className="text-white text-base sm:text-lg lg:text-xl font-bold mb-3 lg:mb-4">
            Choose your view
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <PersonaCard
              href="/register?as=APPLICANT"
              loginHref="/login?role=APPLICANT"
              icon={<Building2 className="h-5 w-5" />}
              title="Provider / Applicant"
              description="Apply for a license, upload documents, and track your application from intake to issuance."
              cta="Register or sign in"
              tone="accent"
            />
            <PersonaCard
              href="/login?role=REGULATOR"
              icon={<Shield className="h-5 w-5" />}
              title="State Regulator"
              description="Review applications, run inspections, enforcement, subsidy, Pre-K, Quality Rated, NIEER."
              cta="Sign in"
              tone="white"
            />
            <PersonaCard
              href="/register?as=PARENT"
              loginHref="/login?role=PARENT"
              icon={<Users className="h-5 w-5" />}
              title="Parent / Family"
              description="Apply for family subsidy, register your children, and find a quality provider."
              cta="Register or sign in"
              tone="ghost"
            />
            <PersonaCard
              href="/search"
              icon={<Search className="h-5 w-5" />}
              title="Public directory"
              description="Search licensed providers — license status, capacity, Quality Rated stars, last inspection."
              cta="Browse providers"
              tone="ghost"
            />
          </div>
        </section>
      </main>

      <footer className="border-t border-navy-700 px-4 sm:px-6 lg:px-8 py-3 text-center text-[10px] sm:text-xs text-navy-300">
        Aegis Child Care Platform · Strategic blueprint for state government.
      </footer>
    </div>
  );
}

function PersonaCard({
  href,
  loginHref,
  icon,
  title,
  description,
  cta,
  tone,
}: {
  href: string;
  loginHref?: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  cta: string;
  tone: "accent" | "white" | "ghost";
}) {
  const styles = {
    accent: "bg-accent-500 text-white hover:bg-accent-600",
    white: "bg-white text-navy-900 hover:bg-slate-50",
    ghost: "bg-navy-800/40 backdrop-blur text-white border border-navy-700 hover:bg-navy-800",
  }[tone];

  return (
    <div className={`group rounded-xl p-4 lg:p-5 transition shadow-lg flex flex-col ${styles}`}>
      <div className="mb-2 lg:mb-3">{icon}</div>
      <div className="text-base lg:text-lg font-bold leading-snug">{title}</div>
      <div className="mt-1 lg:mt-2 text-xs lg:text-sm opacity-90 leading-snug flex-1">
        {description}
      </div>
      <div className="mt-3 lg:mt-4 flex items-center justify-between gap-2 text-xs lg:text-sm font-semibold">
        <Link href={href} className="inline-flex items-center gap-1 hover:underline">
          {cta} <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition" />
        </Link>
        {loginHref && (
          <Link
            href={loginHref}
            className="text-[10px] lg:text-xs opacity-75 hover:opacity-100 hover:underline"
          >
            or sign in
          </Link>
        )}
      </div>
    </div>
  );
}

function FeaturePill({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-center gap-2 bg-navy-800/40 backdrop-blur border border-navy-700 rounded-md px-2.5 py-1.5 text-xs text-navy-100">
      <span className="text-accent-500">{icon}</span>
      <span className="truncate">{text}</span>
    </div>
  );
}
