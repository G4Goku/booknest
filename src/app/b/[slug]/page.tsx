import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BusinessHeader } from "@/components/booking/business-header";
import { PublicServices } from "@/components/booking/public-services";
import { getPublicBusiness, listPublicServices } from "@/server/queries/public";

// No loading.tsx here. It would start the response with status 200 before we know
// whether the business exists, and then notFound() couldn't send a 404 any more.

export async function generateMetadata({
  params,
}: PageProps<"/b/[slug]">): Promise<Metadata> {
  // The page asks for the same business. cache() makes that one database query.
  const business = await getPublicBusiness((await params).slug);
  if (!business) notFound();

  const title = `${business.name}: book an appointment`;
  const description =
    business.description ??
    `See services and book online with ${business.name}.`;
  return {
    title: { absolute: title },
    description,
    // The preview card in WhatsApp and other apps when someone shares the link.
    openGraph: { title, description, type: "website" },
  };
}

export default async function BusinessPage({ params }: PageProps<"/b/[slug]">) {
  const business = await getPublicBusiness((await params).slug);
  if (!business) notFound();

  const services = await listPublicServices(business.id);

  return (
    <div className="grid gap-10">
      <BusinessHeader business={business} />
      <PublicServices slug={business.slug} services={services} />
    </div>
  );
}
