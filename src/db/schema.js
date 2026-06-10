import { pgTable, serial, text, varchar, decimal, integer, timestamp, boolean, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const paymentStatusEnum = pgEnum('payment_status', ['PENDING', 'PAID', 'CANCELLED']);
export const userRoleEnum = pgEnum('user_role', ['ADMIN', 'USER']);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  password: text('password').notNull(),
  role: userRoleEnum('role').default('USER').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const trips = pgTable('trips', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description').notNull(),
  category: varchar('category', { length: 100 }).notNull(),
  price: decimal('price', { precision: 12, scale: 2 }).notNull(),
  maxCapacity: integer('max_capacity').notNull(),
  remainingSlots: integer('remaining_slots').notNull(),
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date').notNull(),
  bannerImage: text('banner_image').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  deletedAt: timestamp('deleted_at'), // Soft Delete
});

export const itineraryDays = pgTable('itinerary_days', {
  id: serial('id').primaryKey(),
  tripId: integer('trip_id').references(() => trips.id, { onDelete: 'cascade' }).notNull(),
  dayNumber: integer('day_number').notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  activities: text('activities').notNull(),
});

export const inclusions = pgTable('inclusions', {
  id: serial('id').primaryKey(),
  tripId: integer('trip_id').references(() => trips.id, { onDelete: 'cascade' }).notNull(),
  item: varchar('item', { length: 255 }).notNull(),
  isExclusion: boolean('is_exclusion').default(false).notNull(),
});

export const bookings = pgTable('bookings', {
  id: serial('id').primaryKey(),
  tripId: integer('trip_id').references(() => trips.id).notNull(),
  bookingCode: varchar('booking_code', { length: 50 }).unique().notNull(),
  customerName: varchar('customer_name', { length: 255 }).notNull(),
  customerEmail: varchar('customer_email', { length: 255 }).notNull(),
  customerPhone: varchar('customer_phone', { length: 20 }).notNull(),
  ticketQuantity: integer('ticket_quantity').notNull(),
  totalPrice: decimal('total_price', { precision: 12, scale: 2 }).notNull(),
  paymentStatus: paymentStatusEnum('payment_status').default('PENDING').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Relationships
export const tripsRelations = relations(trips, ({ many }) => ({
  itineraryDays: many(itineraryDays),
  inclusions: many(inclusions),
  bookings: many(bookings),
}));

export const itineraryDaysRelations = relations(itineraryDays, ({ one }) => ({
  trip: one(trips, {
    fields: [itineraryDays.tripId],
    references: [trips.id],
  }),
}));

export const inclusionsRelations = relations(inclusions, ({ one }) => ({
  trip: one(trips, {
    fields: [inclusions.tripId],
    references: [trips.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  trip: one(trips, {
    fields: [bookings.tripId],
    references: [trips.id],
  }),
}));
