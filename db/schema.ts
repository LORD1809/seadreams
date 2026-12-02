import { sql } from "drizzle-orm";
import { integer, real, sqliteTable, text, check, index } from "drizzle-orm/sqlite-core";

export const bookings = sqliteTable("bookings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  bookingId: text("booking_id").notNull().unique(),
  guestName: text("guest_name").notNull(),
  guestPhone: text("guest_phone").notNull(),
  guestEmail: text("guest_email").notNull().default(""),
  charterDate: text("charter_date").notNull(),
  startTime: text("start_time").notNull(),
  durationHours: integer("duration_hours").notNull(),
  guestCount: integer("guest_count").notNull(),
  occasion: text("occasion").notNull().default("Leisure cruise"),
  notes: text("notes").notNull().default(""),
  yacht: text("yacht").notNull().default("Sea Dreams — 60 ft"),
  location: text("location").notNull().default("Dubai Harbour"),
  status: text("status").notNull().default("pending"),
  totalAed: real("total_aed").notNull().default(0),
  commissionAed: real("commission_aed").notNull().default(0),
  paidAed: real("paid_aed").notNull().default(0),
  adminNotes: text("admin_notes").notNull().default(""),
  sheetRow: integer("sheet_row"),
  sheetSync: text("sheet_sync").notNull().default("queued"),
  sheetError: text("sheet_error").notNull().default(""),
  crewAlert: text("crew_alert").notNull().default("queued"),
  customerAlert: text("customer_alert").notNull().default("queued"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  confirmedAt: text("confirmed_at"),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const fleetSettings=sqliteTable('fleet_settings',{
  id:integer('id').primaryKey(),enforcementEnabled:integer('enforcement_enabled').notNull().default(0),buffer60:integer('buffer_60').notNull().default(15),buffer38:integer('buffer_38').notNull().default(15),
},t=>[check('fleet_singleton',sql`${t.id}=1`),check('fleet_enabled_bool',sql`${t.enforcementEnabled} IN (0,1)`),check('fleet_buffer60_range',sql`${t.buffer60} BETWEEN 15 AND 120`),check('fleet_buffer38_range',sql`${t.buffer38} BETWEEN 15 AND 120`)]);
export const fleetReservations=sqliteTable('fleet_reservations',{
  id:text('id').primaryKey(),bookingId:text('booking_id').unique().references(()=>bookings.bookingId,{onDelete:'cascade'}),yachtId:text('yacht_id').notNull(),startAt:integer('start_at').notNull(),endAt:integer('end_at').notNull(),kind:text('kind').notNull(),state:text('state').notNull().default('active'),expiresAt:integer('expires_at'),revision:integer('revision').notNull().default(1),requestKey:text('request_key').unique(),fingerprint:text('fingerprint'),assignmentReview:integer('assignment_review').notNull().default(0),
},t=>[index('fleet_intervals').on(t.yachtId,t.startAt,t.endAt),check('fleet_boat',sql`${t.yachtId} IN ('sea-dreams-60','sea-dreams-38')`),check('fleet_span',sql`${t.endAt}>${t.startAt}`),check('fleet_kind',sql`${t.kind} IN ('confirmed','hold')`),check('fleet_state',sql`${t.state} IN ('active','cancelled','converted')`),check('fleet_reference',sql`(${t.kind}='confirmed' AND ${t.bookingId} IS NOT NULL AND ${t.expiresAt} IS NULL) OR (${t.kind}='hold' AND ${t.bookingId} IS NULL AND ${t.expiresAt} IS NOT NULL)`)]);
export const fleetCommands=sqliteTable('fleet_commands',{requestKey:text('request_key').primaryKey(),fingerprint:text('fingerprint').notNull(),bookingId:text('booking_id').notNull(),holdId:text('hold_id'),holdRevision:integer('hold_revision'),yachtId:text('yacht_id'),startAt:integer('start_at'),endAt:integer('end_at')});
export const calendarOutbox=sqliteTable('calendar_outbox',{id:integer('id').primaryKey({autoIncrement:true}),bookingId:text('booking_id').notNull(),operation:text('operation').notNull(),payload:text('payload').notNull(),createdAt:text('created_at').notNull().default(sql`CURRENT_TIMESTAMP`),deliveredAt:text('delivered_at'),attempts:integer('attempts').notNull().default(0),leaseUntil:integer('lease_until'),nextAttemptAt:integer('next_attempt_at').notNull().default(0),lastError:text('last_error').notNull().default('')});
export const calendarMappings=sqliteTable('calendar_mappings',{bookingId:text('booking_id').primaryKey(),calendarId:text('calendar_id').notNull(),eventId:text('event_id').notNull(),revision:integer('revision').notNull().default(0),updatedAt:text('updated_at').notNull().default(sql`CURRENT_TIMESTAMP`)});
