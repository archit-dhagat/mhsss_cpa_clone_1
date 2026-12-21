import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { agencyPageTitle } from "@/components/brand/brand";
import { ServicePage } from "@/components/services/ServicePage";
import { getServiceValues } from "@/lib/settings";
import { SERVICE_SLUGS, getService, isServiceSlug, type ServiceValues } from "@/lib/services";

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
  return getServiceValues();
}

export default async function ServiceDetailPage({ params }: { params: { slug: string } }) {
  if (!isServiceSlug(params.slug)) notFound();
  return <ServicePage service={getService(params.slug, await liveValues())} />;
}
