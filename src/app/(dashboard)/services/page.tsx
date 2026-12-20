import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { ServicesTable } from "@/components/services/services-table";
import { buttonVariants } from "@/components/ui/button";
import { MANAGER_ROLES } from "@/lib/roles";
import { listServices } from "@/server/queries/services";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Services" };

export default async function ServicesPage() {
  const { business, membership } = await requireMembership();
  const services = await listServices(business.id);
  const canManage = MANAGER_ROLES.some((role) => role === membership.role);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title="Services"
          description="What customers can book with you."
        />
        {canManage && (
          <Link href="/services/new" className={buttonVariants({ size: "lg" })}>
            Add service
          </Link>
        )}
      </div>
      {services.length > 0 ? (
        <ServicesTable services={services} canManage={canManage} />
      ) : (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">No services yet</p>
          <p className="mt-1 text-muted-foreground">
            {canManage
              ? "Add your first service, like a 30-minute haircut."
              : "An owner or admin can add them."}
          </p>
        </div>
      )}
    </div>
  );
}
