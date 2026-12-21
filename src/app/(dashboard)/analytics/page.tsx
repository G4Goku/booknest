import { cn } from "cn";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import {
  BookingsPerWeek,
  BusyHours,
  RevenuePerWeek,
} from "@/components/analytics/charts";
import { TopServices } from "@/components/analytics/top-services";
import { Totals } from "@/components/analytics/totals";
import { WidgetSkeleton } from "@/components/analytics/widget";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { getAnalyticsRange, WEEK_OPTIONS } from "@/lib/analytics";
import { MANAGER_ROLES } from "@/lib/roles";
import { analyticsParamsSchema } from "@/lib/validations/analytics";
import { requireMembership } from "@/server/session";

export const metadata: Metadata = { title: "Analytics" };

const WIDGETS = [BookingsPerWeek, RevenuePerWeek, TopServices, BusyHours];

export default async function AnalyticsPage({
  searchParams,
}: PageProps<"/analytics">) {
  const { business } = await requireMembership({ roles: MANAGER_ROLES });
  const { weeks } = analyticsParamsSchema.parse(await searchParams);
  const scope = {
    ...getAnalyticsRange(new Date(), weeks, business.timezone),
    businessId: business.id,
    timeZone: business.timezone,
  };

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title="Analytics"
          description="Weeks start on Monday. This week isn't over yet."
        />
        <nav aria-label="Period" className="flex gap-2">
          {WEEK_OPTIONS.map((option) => (
            <Link
              key={option}
              href={`/analytics?weeks=${option}`}
              aria-current={option === weeks ? "true" : undefined}
              className={cn(
                buttonVariants({
                  variant: option === weeks ? "default" : "outline",
                  size: "lg",
                }),
              )}
            >
              {option} weeks
            </Link>
          ))}
        </nav>
      </div>

      {/* The key makes a new boundary for each period. With the old one, React would
          keep showing the old numbers until the new ones are ready. */}
      <Suspense
        key={`totals-${weeks}`}
        fallback={<WidgetSkeleton height="h-28" />}
      >
        <Totals scope={scope} />
      </Suspense>
      <div className="grid gap-6 xl:grid-cols-2">
        {WIDGETS.map((AnalyticsWidget, index) => (
          <Suspense
            key={`${index}-${weeks}`}
            fallback={<WidgetSkeleton height="h-80" />}
          >
            <AnalyticsWidget scope={scope} />
          </Suspense>
        ))}
      </div>
    </div>
  );
}
