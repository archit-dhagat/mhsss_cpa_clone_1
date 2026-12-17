import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { agencyPageTitle } from "@/components/brand/brand";
import { ServicePage } from "@/components/services/ServicePage";
import { getConfigNumber } from "@/lib/config";
import { SERVICE_SLUGS, getService, isServiceSlug, type ServiceValues } from "@/lib/services";
import { getSubsidyTerms } from "@/lib/subsidy-server";

// Amounts and fees are read from live config (StateConfig), so render per request.
export const dynamic = "force-dynamic";
export const dynamicParams = false;

export function generateStaticParams() {
  return SERVICE_SLUGS.map((slug) => ({ slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  if (!isServiceSlug(params.slug)) return {};
  return { title: { absolute: agencyPageTitle(getService(params.slug).title) } };
}

async function liveValues(): Promise<ServiceValues> {
  const [terms, day, night, home] = await Promise.all([
    getSubsidyTerms(),
    getConfigNumber("FEE", "LICENCE_FEE_DAY_CARE"),
    getConfigNumber("FEE", "LICENCE_FEE_NIGHT_CARE"),
    getConfigNumber("FEE", "LICENCE_FEE_HOME_BASED"),
  ]);
  return {
    subsidyPerChild: terms.perChild,
    subsidyMonths: terms.months,
    licenceFees: { DAY_CARE: day, NIGHT_CARE: night, HOME_BASED: home },
  };
}

export default async function ServiceDetailPage({ params }: { params: { slug: string } }) {
  if (!isServiceSlug(params.slug)) notFound();
  return <ServicePage service={getService(params.slug, await liveValues())} />;
}
