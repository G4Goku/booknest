import { Suspense, type ComponentProps } from "react";

import { SlotList, SlotListSkeleton } from "@/components/booking/slot-list";
import { formatDay } from "@/lib/time";

type SlotSectionProps = ComponentProps<typeof SlotList> & {
  date: string;
  /** Changes with every choice that changes the times. */
  choiceKey: string;
};

export function SlotSection({ date, choiceKey, ...list }: SlotSectionProps) {
  return (
    <section className="grid gap-3">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">
          Free times on {formatDay(date, "long")}
        </h2>
        <p className="text-sm text-muted-foreground">
          In {list.timeZone.replaceAll("_", " ")} time
        </p>
      </div>
      {/* A new key makes React show the skeleton again for each new choice. Without
          it, the old day's times would stay until the new ones load. */}
      <Suspense key={choiceKey} fallback={<SlotListSkeleton />}>
        <SlotList {...list} />
      </Suspense>
    </section>
  );
}
