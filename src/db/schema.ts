import { relations } from "drizzle-orm";
import {
  boolean,
  date,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const apartments = pgTable("apartments", {
  id: uuid("id").defaultRandom().primaryKey(),
  user_id: text("user_id"),
  name: text("name").notNull(),
  description: text("description"),
  address: text("address"),
  gmaps: text("gmaps"),
  electric_number: text("electric_number"),
  water_number: text("water_number"),
  created_at: timestamp("created_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
});

export const houses = pgTable("houses", {
  id: uuid("id").defaultRandom().primaryKey(),
  user_id: text("user_id"),
  name: text("name").notNull(),
  status: text("status").default("available").notNull(),
  price: text("price").notNull(),
  apartment_id: uuid("apartment_id")
    .notNull()
    .references(() => apartments.id, { onDelete: "cascade" }),
  created_at: timestamp("created_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
});

export const tenants = pgTable("tenants", {
  id: uuid("id").defaultRandom().primaryKey(),
  user_id: text("user_id"),
  name: text("name"),
  phone: text("phone"),
  ktp_address: text("ktp_address"),
  // Cloudinary public id of the private KTP photo; the image itself is read through api/ktp/[tenantId].
  ktp_public_id: text("ktp_public_id"),
  note: text("note"),
  created_at: timestamp("created_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
});

export const rentals = pgTable("rentals", {
  id: serial("id").primaryKey(),
  user_id: text("user_id"),
  house_id: uuid("house_id")
    .notNull()
    .references(() => houses.id, { onDelete: "cascade" }),
  tenant_id: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id, { onDelete: "cascade" }),
  move_in: date("move_in", { mode: "string" }).notNull(),
  move_out: date("move_out", { mode: "string" }).notNull(),
  monthly_price: text("monthly_price").notNull(),
  status: text("status").default("active").notNull(),
  note: text("note"),
  // Late fee (ADR 0016): null means "use the app default".
  late_fee_per_day: text("late_fee_per_day"),
  late_fee_grace_days: integer("late_fee_grace_days"),
  late_fee_waived: boolean("late_fee_waived").default(false).notNull(),
  created_at: timestamp("created_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  user_id: text("user_id"),
  rental_id: integer("rental_id")
    .notNull()
    .references(() => rentals.id, { onDelete: "cascade" }),
  amount: text("amount").notNull(),
  // "rent" settles months; "fee" pays the late fee (ADR 0016).
  kind: text("kind").default("rent").notNull(),
  note: text("note"),
  for_month: date("for_month", { mode: "string" }).notNull(),
  created_at: timestamp("created_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
});

// Single row (id 1): the late fee defaults for every rental.
export const appSettings = pgTable("app_settings", {
  id: integer("id").primaryKey().default(1),
  late_fee_per_day: text("late_fee_per_day").default("10000").notNull(),
  late_fee_grace_days: integer("late_fee_grace_days").default(3).notNull(),
  late_fee_cap_percent: integer("late_fee_cap_percent").default(100).notNull(),
});

// A tenant's promise to pay later, possibly on a condition ("after the land is sold").
export const paymentPromises = pgTable("payment_promises", {
  id: serial("id").primaryKey(),
  rental_id: integer("rental_id")
    .notNull()
    .references(() => rentals.id, { onDelete: "cascade" }),
  note: text("note").notNull(),
  amount: text("amount"),
  review_on: date("review_on", { mode: "string" }).notNull(),
  freeze_fee: boolean("freeze_fee").default(true).notNull(),
  status: text("status").default("active").notNull(),
  created_at: timestamp("created_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
});

export const expenses = pgTable("expenses", {
  id: uuid("id").defaultRandom().primaryKey(),
  user_id: text("user_id"),
  apartment_id: uuid("apartment_id")
    .notNull()
    .references(() => apartments.id, { onDelete: "cascade" }),
  category: text("category").default("other").notNull(),
  description: text("description").notNull(),
  amount: text("amount").notNull(),
  expense_date: date("expense_date", { mode: "string" }).notNull(),
  meter_reading_before: text("meter_reading_before"),
  meter_reading_after: text("meter_reading_after"),
  receipt_url: text("receipt_url"),
  note: text("note"),
  created_at: timestamp("created_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
});

export const notes = pgTable("notes", {
  id: serial("id").primaryKey(),
  user_id: text("user_id"),
  title: text("title").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull(),
  priority: text("priority").notNull(),
  apartment_id: uuid("apartment_id").references(() => apartments.id, {
    onDelete: "set null",
  }),
  created_at: timestamp("created_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
  updated_at: timestamp("updated_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
});

// One row per device that turned on the daily reminder (ADR 0015). `endpoint` is unique per browser install.
export const pushSubscriptions = pgTable("push_subscriptions", {
  id: serial("id").primaryKey(),
  user_id: text("user_id"),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  created_at: timestamp("created_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
});

export const apartmentsRelations = relations(apartments, ({ many }) => ({
  houses: many(houses),
  expenses: many(expenses),
  notes: many(notes),
}));

export const housesRelations = relations(houses, ({ one, many }) => ({
  apartment: one(apartments, {
    fields: [houses.apartment_id],
    references: [apartments.id],
  }),
  rentals: many(rentals),
}));

export const tenantsRelations = relations(tenants, ({ many }) => ({
  rentals: many(rentals),
}));

export const rentalsRelations = relations(rentals, ({ one, many }) => ({
  house: one(houses, {
    fields: [rentals.house_id],
    references: [houses.id],
  }),
  tenant: one(tenants, {
    fields: [rentals.tenant_id],
    references: [tenants.id],
  }),
  payments: many(payments),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  rental: one(rentals, {
    fields: [payments.rental_id],
    references: [rentals.id],
  }),
}));

export const expensesRelations = relations(expenses, ({ one }) => ({
  apartment: one(apartments, {
    fields: [expenses.apartment_id],
    references: [apartments.id],
  }),
}));

export const notesRelations = relations(notes, ({ one }) => ({
  apartment: one(apartments, {
    fields: [notes.apartment_id],
    references: [apartments.id],
  }),
}));
