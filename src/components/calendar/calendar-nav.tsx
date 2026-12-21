import { cn } from "cn";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

type CalendarNavProps = {
  view: "day" | "week";
  previous: string;
  next: string;
  today: string;
  staff: { id: string; name: string }[];
  selectedStaff?: string;
  hrefFor: (change: { view?: string; date?: string; staff?: string }) => string;
};

export function CalendarNav(props: CalendarNavProps) {
  const { view, previous, next, today, staff, selectedStaff, hrefFor } = props;
  // cn drops the base border-transparent, which would hide the border.
  const linkClass = (isSelected = false) =>
    cn(
      buttonVariants({
        variant: isSelected ? "default" : "outline",
        size: "lg",
      }),
    );
  const people = [{ id: "", name: "Everyone" }, ...staff];

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <nav aria-label="Dates" className="flex gap-2">
          <Link href={hrefFor({ date: previous })} className={linkClass()}>
            Previous<span className="sr-only"> {view}</span>
          </Link>
          <Link href={hrefFor({ date: today })} className={linkClass()}>
            Today
          </Link>
          <Link href={hrefFor({ date: next })} className={linkClass()}>
            Next<span className="sr-only"> {view}</span>
          </Link>
        </nav>
        <nav aria-label="View" className="flex gap-2">
          {(["day", "week"] as const).map((option) => (
            <Link
              key={option}
              href={hrefFor({ view: option })}
              aria-current={option === view ? "true" : undefined}
              className={linkClass(option === view)}
            >
              {option === "day" ? "Day" : "Week"}
            </Link>
          ))}
        </nav>
      </div>
      {staff.length > 1 && (
        <nav aria-label="Team" className="flex flex-wrap gap-2">
          {people.map(({ id, name }) => {
            const isSelected = id === (selectedStaff ?? "");
            return (
              <Link
                key={id}
                href={hrefFor({ staff: id })}
                aria-current={isSelected ? "true" : undefined}
                className={linkClass(isSelected)}
              >
                {name}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
