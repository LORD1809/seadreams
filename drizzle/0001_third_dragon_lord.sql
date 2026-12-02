CREATE TABLE `calendar_mappings` (
	`booking_id` text PRIMARY KEY NOT NULL,
	`calendar_id` text NOT NULL,
	`event_id` text NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `calendar_outbox` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`booking_id` text NOT NULL,
	`operation` text NOT NULL,
	`payload` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`delivered_at` text,
	`attempts` integer DEFAULT 0 NOT NULL,
	`lease_until` integer,
	`next_attempt_at` integer DEFAULT 0 NOT NULL,
	`last_error` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `fleet_commands` (
	`request_key` text PRIMARY KEY NOT NULL,
	`fingerprint` text NOT NULL,
	`booking_id` text NOT NULL,
	`hold_id` text,
	`hold_revision` integer,
	`yacht_id` text,
	`start_at` integer,
	`end_at` integer
);
--> statement-breakpoint
CREATE TABLE `fleet_reservations` (
	`id` text PRIMARY KEY NOT NULL,
	`booking_id` text,
	`yacht_id` text NOT NULL,
	`start_at` integer NOT NULL,
	`end_at` integer NOT NULL,
	`kind` text NOT NULL,
	`state` text DEFAULT 'active' NOT NULL,
	`expires_at` integer,
	`revision` integer DEFAULT 1 NOT NULL,
	`request_key` text,
	`fingerprint` text,
	`assignment_review` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`booking_id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "fleet_boat" CHECK("fleet_reservations"."yacht_id" IN ('sea-dreams-60','sea-dreams-38')),
	CONSTRAINT "fleet_span" CHECK("fleet_reservations"."end_at">"fleet_reservations"."start_at"),
	CONSTRAINT "fleet_kind" CHECK("fleet_reservations"."kind" IN ('confirmed','hold')),
	CONSTRAINT "fleet_state" CHECK("fleet_reservations"."state" IN ('active','cancelled','converted')),
	CONSTRAINT "fleet_reference" CHECK(("fleet_reservations"."kind"='confirmed' AND "fleet_reservations"."booking_id" IS NOT NULL AND "fleet_reservations"."expires_at" IS NULL) OR ("fleet_reservations"."kind"='hold' AND "fleet_reservations"."booking_id" IS NULL AND "fleet_reservations"."expires_at" IS NOT NULL))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fleet_reservations_booking_id_unique` ON `fleet_reservations` (`booking_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX `fleet_reservations_request_key_unique` ON `fleet_reservations` (`request_key`);
--> statement-breakpoint
CREATE INDEX `fleet_intervals` ON `fleet_reservations` (`yacht_id`,`start_at`,`end_at`);
--> statement-breakpoint
CREATE TABLE `fleet_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`enforcement_enabled` integer DEFAULT 0 NOT NULL,
	`buffer_60` integer DEFAULT 15 NOT NULL,
	`buffer_38` integer DEFAULT 15 NOT NULL,
	CONSTRAINT "fleet_singleton" CHECK("fleet_settings"."id"=1),
	CONSTRAINT "fleet_enabled_bool" CHECK("fleet_settings"."enforcement_enabled" IN (0,1)),
	CONSTRAINT "fleet_buffer60_range" CHECK("fleet_settings"."buffer_60" BETWEEN 15 AND 120),
	CONSTRAINT "fleet_buffer38_range" CHECK("fleet_settings"."buffer_38" BETWEEN 15 AND 120)
);
