-- Custom migration: Drizzle's schema files can't describe exclusion constraints.

-- A GiST index can compare ranges, but not plain uuids. This extension adds that.
CREATE EXTENSION IF NOT EXISTS btree_gist;--> statement-breakpoint

-- Refuse a booking when another row has the same staff member (=) and a time range
-- that overlaps (&&). '[)' includes the start but not the end, so back-to-back
-- bookings are fine. Only confirmed bookings count: a cancelled one frees its time.
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_no_overlap"
  EXCLUDE USING gist (
    "membership_id" WITH =,
    tstzrange("starts_at", "blocked_until", '[)') WITH &&
  ) WHERE ("status" = 'confirmed');
