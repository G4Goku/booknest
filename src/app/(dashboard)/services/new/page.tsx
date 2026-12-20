import type { Metadata } from "next";

import { PageHeader } from "@/components/page-header";
import { ServiceForm } from "@/components/services/service-form";
import { MANAGER_ROLES } from "@/lib/roles";
import { createService } from "@/server/actions/services";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Add service" };

export default async function NewServicePage() {
  await requireMembership({ roles: MANAGER_ROLES });

  return (
    <div className="grid gap-6">
      <PageHeader title="Add service" />
      <ServiceForm
        action={createService}
        defaultValues={{
          name: "",
          description: "",
          durationMinutes: "30",
          bufferMinutes: "0",
          price: "",
        }}
        submitLabel="Add service"
      />
    </div>
  );
}
