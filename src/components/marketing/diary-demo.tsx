"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

// A sample day, counted in half-hour rows from 10:00 am. It only illustrates the
// idea: the real slot rules are in src/lib/slots.ts (Phase 7).
const OPENS_AT = 10;
const ROWS = 14;

const SERVICES = [
  { name: "Haircut", rows: 1, length: "30 min" },
  { name: "Facial", rows: 2, length: "1 hour" },
  { name: "Colour", rows: 3, length: "1 hr 30" },
] as const;

const TAKEN = [
  { row: 1, rows: 1, text: "Meera, haircut" },
  { row: 3, rows: 2, text: "Kavya, facial" },
  { row: 6, rows: 2, text: "Lunch" },
  { row: 11, rows: 1, text: "Divya, haircut" },
] as const;

function timeAt(row: number) {
  const hour = OPENS_AT + Math.floor(row / 2);
  const minutes = row % 2 ? "30" : "00";
  return `${hour > 12 ? hour - 12 : hour}:${minutes} ${hour >= 12 ? "pm" : "am"}`;
}

/** True if a service of this length can start here without touching anything. */
function fits(row: number, rows: number) {
  const end = row + rows;
  return (
    end <= ROWS && TAKEN.every((t) => end <= t.row || t.row + t.rows <= row)
  );
}

export function DiaryDemo() {
  const [service, setService] = useState<(typeof SERVICES)[number]>(
    SERVICES[0],
  );
  const [booked, setBooked] = useState<number | null>(8);

  function chooseService(next: (typeof SERVICES)[number]) {
    setService(next);
    if (booked !== null && !fits(booked, next.rows)) setBooked(null);
  }

  return (
    <section
      aria-label="Try booking a time"
      className="w-full rounded-md bg-white p-4 text-bottle shadow-[0_24px_60px_-30px_#123b32] sm:p-6"
    >
      <p className="text-xl font-semibold">Thursday with Priya</p>
      <p className="text-moss">Pick a service, then tap a free time.</p>

      <div role="group" aria-label="Service" className="mt-4 flex gap-2">
        {SERVICES.map((option) => (
          <button
            key={option.name}
            type="button"
            aria-pressed={option === service}
            onClick={() => chooseService(option)}
            className={cn(
              "flex-1 rounded-md px-2 py-2 text-left leading-tight outline-none focus-visible:ring-3 focus-visible:ring-rani sm:px-3",
              option === service
                ? "bg-bottle text-white"
                : "bg-leaf hover:bg-sage",
            )}
          >
            <span className="block font-semibold">{option.name}</span>
            <span className="text-sm">{option.length}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 grid auto-rows-[2.25rem] grid-cols-[4.5rem_1fr]">
        {Array.from({ length: ROWS }, (_, row) => (
          <div
            key={row}
            style={{ gridRow: row + 1 }}
            className="col-span-full col-start-1 border-t border-sage pt-2 text-sm text-moss"
          >
            {row % 2 === 0 && timeAt(row)}
          </div>
        ))}

        {TAKEN.map((entry) => (
          <div
            key={entry.row}
            style={{ gridRow: `${entry.row + 1} / span ${entry.rows}` }}
            className="col-start-2 mt-px bg-leaf px-3 py-1.5"
          >
            {entry.text}
          </div>
        ))}

        {Array.from({ length: ROWS }, (_, row) => {
          const isBooked = row === booked;
          const isCovered =
            booked !== null && row > booked && row < booked + service.rows;
          if (isCovered || !fits(row, service.rows)) return null;

          return (
            <button
              key={row}
              type="button"
              aria-pressed={isBooked}
              onClick={() => setBooked(row)}
              style={{
                gridRow: `${row + 1} / span ${isBooked ? service.rows : 1}`,
              }}
              className={cn(
                "col-start-2 mt-px px-3 py-1.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-rani focus-visible:ring-inset",
                isBooked
                  ? "animate-write-in bg-rani font-semibold text-white focus-visible:ring-bottle motion-reduce:animate-none"
                  : "text-moss hover:bg-rani/10 hover:text-rani",
              )}
            >
              {isBooked ? `You, ${service.name.toLowerCase()}` : "Free"}
              {/* Read aloud only: the time is in the column on the left. */}
              <span className="sr-only"> at {timeAt(row)}</span>
            </button>
          );
        })}
      </div>

      <p role="status" className="mt-4 border-t border-sage pt-4 font-semibold">
        {booked === null
          ? `${service.name} needs a longer gap. Pick another free time.`
          : `${service.name} with Priya, Thursday at ${timeAt(booked)}.`}
      </p>
    </section>
  );
}
