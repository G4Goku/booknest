import { cn } from "cn";
import Link from "next/link";

import { ChoiceLink } from "@/components/booking/choice-link";
import { buttonVariants } from "@/components/ui/button";
import type { getBookingWeek } from "@/lib/booking-week";
import { formatDay } from "@/lib/time";

type DatePickerProps = {
  week: ReturnType<typeof getBookingWeek>;
  hrefFor: (date: string) => string;
};

export function DatePicker({ week, hrefFor }: DatePickerProps) {
  const pages = [
    { label: "Earlier", date: week.earlier },
    { label: "Later", date: week.later },
  ];

  return (
    <section aria-labelledby="day-heading" className="grid gap-3">
      <div className="flex min-h-9 items-center justify-between gap-4">
        <h2 id="day-heading" className="text-lg font-semibold tracking-tight">
          Which day?
        </h2>
        <div className="flex gap-2">
          {pages.map(
            ({ label, date }) =>
              date && (
                <Link
                  key={label}
                  href={hrefFor(date)}
                  scroll={false}
                  // cn drops the base border-transparent, which would hide the border.
                  className={cn(
                    buttonVariants({ variant: "outline", size: "lg" }),
                  )}
                >
                  {label}
                  <span className="sr-only"> days</span>
                </Link>
              ),
          )}
        </div>
      </div>
      <ul className="grid grid-cols-7 gap-1 sm:gap-2">
        {week.days.map((date) => (
          <li key={date}>
            <ChoiceLink
              href={hrefFor(date)}
              isSelected={date === week.date}
              className="flex-col px-0"
            >
              <span className="sr-only">{formatDay(date, "long")}</span>
              <span aria-hidden className="text-xs">
                {formatDay(date, "weekday")}
              </span>
              <span aria-hidden className="text-lg font-medium tabular-nums">
                {Number(date.slice(-2))}
              </span>
              <span aria-hidden className="text-xs">
                {formatDay(date, "month")}
              </span>
            </ChoiceLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
