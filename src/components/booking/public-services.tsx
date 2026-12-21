import { formatDuration } from "@/lib/duration";
import { formatPaise } from "@/lib/money";
import type { listPublicServices } from "@/server/queries/public";

type Service = Awaited<ReturnType<typeof listPublicServices>>[number];

export function PublicServices({ services }: { services: Service[] }) {
  return (
    <section className="grid gap-4">
      <h2 className="text-xl font-semibold tracking-tight">Services</h2>
      {services.length === 0 ? (
        <p className="text-muted-foreground">
          There&apos;s nothing to book online yet. Please check back soon.
        </p>
      ) : (
        <ul className="divide-y border-y">
          {services.map((service) => (
            <li key={service.id} className="flex justify-between gap-6 py-4">
              <div className="min-w-0">
                <h3 className="font-medium wrap-anywhere">{service.name}</h3>
                <p className="text-sm text-muted-foreground">
                  {formatDuration(service.durationMinutes)}
                </p>
                {service.description && (
                  <p className="mt-2 max-w-prose text-sm wrap-anywhere whitespace-pre-line">
                    {service.description}
                  </p>
                )}
              </div>
              <p className="font-medium tabular-nums">
                {formatPaise(service.pricePaise)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
