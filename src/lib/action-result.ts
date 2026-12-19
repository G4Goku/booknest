/** What every Server Action returns. Expected failures are returned, not thrown. */
export type ActionResult<Field extends string = string, Data = undefined> =
  | { ok: true; data: Data }
  | {
      ok: false;
      error?: string;
      fieldErrors?: Partial<Record<Field, string[]>>;
      // React resets a form after its action runs, so typed values are sent back
      // to refill it. Never return passwords or other secrets here.
      values?: Partial<Record<Field, string>>;
    };
