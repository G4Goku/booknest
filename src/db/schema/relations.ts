import { relations } from "drizzle-orm";

import { account, session, user } from "./auth";
import { timeOff, weeklyHours } from "./availability";
import { bookingEvents } from "./booking-events";
import { bookings } from "./bookings";
import { businesses } from "./businesses";
import { customers } from "./customers";
import { invitations } from "./invitations";
import { memberships } from "./memberships";
import { services, staffServices } from "./services";

// Relations tell Drizzle's db.query API how tables join, so `with: { ... }` works.
// They create nothing in Postgres: the foreign keys in the table files do that.
//
// `one` goes on the table that holds the foreign key; `many` is the other side.
// They live in one file because tables point at each other, and importing in both
// directions between table files would be circular.

export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
  memberships: many(memberships),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, { fields: [session.userId], references: [user.id] }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, { fields: [account.userId], references: [user.id] }),
}));

export const businessesRelations = relations(businesses, ({ many }) => ({
  memberships: many(memberships),
  invitations: many(invitations),
  services: many(services),
  customers: many(customers),
  bookings: many(bookings),
}));

export const membershipsRelations = relations(memberships, ({ one, many }) => ({
  business: one(businesses, {
    fields: [memberships.businessId],
    references: [businesses.id],
  }),
  user: one(user, { fields: [memberships.userId], references: [user.id] }),
  staffServices: many(staffServices),
  weeklyHours: many(weeklyHours),
  timeOff: many(timeOff),
  bookings: many(bookings),
  sentInvitations: many(invitations),
}));

export const invitationsRelations = relations(invitations, ({ one }) => ({
  business: one(businesses, {
    fields: [invitations.businessId],
    references: [businesses.id],
  }),
  inviter: one(memberships, {
    fields: [invitations.invitedBy],
    references: [memberships.id],
  }),
}));

export const servicesRelations = relations(services, ({ one, many }) => ({
  business: one(businesses, {
    fields: [services.businessId],
    references: [businesses.id],
  }),
  staffServices: many(staffServices),
  bookings: many(bookings),
}));

// Many-to-many goes through the join table: service -> staffServices -> membership.
export const staffServicesRelations = relations(staffServices, ({ one }) => ({
  membership: one(memberships, {
    fields: [staffServices.membershipId],
    references: [memberships.id],
  }),
  service: one(services, {
    fields: [staffServices.serviceId],
    references: [services.id],
  }),
}));

export const weeklyHoursRelations = relations(weeklyHours, ({ one }) => ({
  membership: one(memberships, {
    fields: [weeklyHours.membershipId],
    references: [memberships.id],
  }),
}));

export const timeOffRelations = relations(timeOff, ({ one }) => ({
  membership: one(memberships, {
    fields: [timeOff.membershipId],
    references: [memberships.id],
  }),
}));

export const customersRelations = relations(customers, ({ one, many }) => ({
  business: one(businesses, {
    fields: [customers.businessId],
    references: [businesses.id],
  }),
  bookings: many(bookings),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  business: one(businesses, {
    fields: [bookings.businessId],
    references: [businesses.id],
  }),
  service: one(services, {
    fields: [bookings.serviceId],
    references: [services.id],
  }),
  // The staff member
  membership: one(memberships, {
    fields: [bookings.membershipId],
    references: [memberships.id],
  }),
  customer: one(customers, {
    fields: [bookings.customerId],
    references: [customers.id],
  }),
  events: many(bookingEvents),
}));

export const bookingEventsRelations = relations(bookingEvents, ({ one }) => ({
  booking: one(bookings, {
    fields: [bookingEvents.bookingId],
    references: [bookings.id],
  }),
}));
