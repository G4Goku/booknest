import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { PageHeader } from "@/components/page-header";
import { ServiceForm } from "@/components/services/service-form";
import { SubmitButton } from "@/components/submit-button";
import { paiseToInput } from "@/lib/money";
import { MANAGER_ROLES } from "@/lib/roles";
import {
  deleteService,
  setServiceActive,
  updateService,
} from "@/server/actions/services";
import { parseId } from "@/server/parse-id";
import { getService } from "@/server/queries/services";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Edit service" };

export default async function EditServicePage({
  params,
}: PageProps<"/services/[id]/edit">) {
  const { business } = await requireMembership({ roles: MANAGER_ROLES });

  // `params` is a Promise in Next.js 16.
  const id = parseId((await params).id);

  const service = await getService(business.id, id);
  if (!service) notFound();

  return (
    <div className="grid max-w-md gap-10">
      <div className="grid gap-6">
        <PageHeader title="Edit service" />
        <ServiceForm
          action={updateService.bind(null, service.id)}
          defaultValues={{
            name: service.name,
            description: service.description ?? "",
            durationMinutes: String(service.durationMinutes),
            bufferMinutes: String(service.bufferMinutes),
            price: paiseToInput(service.pricePaise),
          }}
          submitLabel="Save changes"
        />
      </div>

      <section className="grid justify-items-start gap-3 border-t pt-6">
        <div>
          <h2 className="font-medium">
            {service.isActive
              ? "This service is active"
              : "This service is inactive"}
          </h2>
          <p className="mt-1 text-muted-foreground">
            {service.isActive
              ? "Customers can book it. Making it inactive stops new bookings and keeps the ones you have."
              : "Customers can't book it. Bookings already made are still on."}
          </p>
        </div>
        <form
          action={setServiceActive.bind(null, service.id, !service.isActive)}
        >
          <SubmitButton
            variant="outline"
            className="w-auto"
            pendingText="Saving…"
          >
            {service.isActive ? "Make inactive" : "Make active"}
          </SubmitButton>
        </form>
      </section>

      <section className="grid justify-items-start gap-3 border-t pt-6">
        <div>
          <h2 className="font-medium">Delete this service</h2>
          <p className="mt-1 text-muted-foreground">
            You can only delete a service that has never been booked.
          </p>
        </div>
        <ConfirmDialog
          trigger="Delete service"
          title={`Delete ${service.name}?`}
          description="This can't be undone."
          confirmLabel="Delete service"
          pendingText="Deleting…"
          action={deleteService.bind(null, service.id)}
        />
      </section>
    </div>
  );
}
