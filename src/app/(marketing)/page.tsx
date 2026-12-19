import type { Metadata } from "next";

import { CtaLink } from "@/components/marketing/cta-link";
import { DiaryDemo } from "@/components/marketing/diary-demo";

export const metadata: Metadata = {
  // `absolute` skips the "%s · BookNest" template.
  title: { absolute: "BookNest: online booking for small businesses" },
  description:
    "Share one link. Customers pick a service, a person and a free time, without calling you or creating an account.",
};

const EVERYDAY = [
  {
    title: "Everyone keeps their own hours",
    text: "Set each person's week, with a lunch break if they take one, and block out days off.",
  },
  {
    title: "Staff see their own bookings",
    text: "You see the whole shop. They see their day.",
  },
  {
    title: "Customers change their own plans",
    text: "Every confirmation email has a link to move or cancel the booking.",
  },
  {
    title: "Phone calls still count",
    text: "Add walk-ins and phone bookings yourself, in the same diary.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="mx-auto grid w-full max-w-6xl items-start gap-12 px-5 pt-8 pb-20 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-16 lg:pb-28">
        <div className="lg:sticky lg:top-16">
          <h1 className="text-[clamp(3rem,8.5vw,6rem)] leading-[0.92] font-bold text-balance font-stretch-condensed">
            An appointment book that fills itself in
          </h1>
          <p className="mt-6 max-w-md text-xl leading-snug">
            Share one link. Customers pick a service, a person and a free time,
            without calling you or creating an account.
          </p>
          <CtaLink className="mt-8" />
        </div>
        <DiaryDemo />
      </section>

      <section className="bg-bottle text-white">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div>
            <h2 className="text-5xl leading-none font-bold text-balance font-stretch-condensed sm:text-6xl">
              Two people tap 4:00&nbsp;pm. One gets it.
            </h2>
            <p className="mt-5 max-w-md text-leaf">
              Even in the same second, a time can only be booked once. The other
              person sees what&rsquo;s still free, and you never have to make
              the awkward call.
            </p>
          </div>
          <dl className="grid gap-3">
            <div className="rounded-md bg-white p-5 text-bottle">
              <dt className="text-moss">What Asha sees</dt>
              <dd className="text-2xl leading-tight font-semibold">
                You&rsquo;re booked for 4:00 pm.
              </dd>
            </div>
            <div className="rounded-md border border-moss p-5">
              <dt className="text-sage">What Ravi sees</dt>
              <dd className="text-2xl leading-tight font-semibold">
                4:00 pm was just taken. 4:30 and 5:00 are free.
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <h2 className="max-w-xl text-5xl leading-none font-bold text-balance font-stretch-condensed sm:text-6xl">
          Works the way your shop already does
        </h2>
        <dl className="mt-12 grid gap-x-16 gap-y-10 sm:grid-cols-2">
          {EVERYDAY.map((item) => (
            <div key={item.title}>
              <dt className="text-2xl leading-tight font-semibold">
                {item.title}
              </dt>
              <dd className="mt-2 max-w-md text-moss">{item.text}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-16 flex flex-wrap items-center gap-x-8 gap-y-5">
          <CtaLink />
          <p className="max-w-sm text-moss">
            Add your services, your team and your hours, then share the link.
          </p>
        </div>
      </section>
    </>
  );
}
