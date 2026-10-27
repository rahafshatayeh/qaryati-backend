CREATE TABLE `village_histories` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`village_id` integer NOT NULL,
	`overview` text NOT NULL,
	`source` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `village_histories_village_id_unique` ON `village_histories` (`village_id`);--> statement-breakpoint
CREATE TABLE `historical_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`village_id` integer NOT NULL,
	`title` text NOT NULL,
	`description` text,
	`event_year` integer NOT NULL,
	`source` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_historical_events_village_year` ON `historical_events` (`village_id`,`event_year`);--> statement-breakpoint
CREATE TABLE `heritage_sites` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`village_id` integer NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`type` text NOT NULL,
	`source` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_heritage_sites_village_type` ON `heritage_sites` (`village_id`,`type`);--> statement-breakpoint
CREATE TABLE `cultural_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`village_id` integer NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`category` text NOT NULL,
	`source` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_cultural_items_village_category` ON `cultural_items` (`village_id`,`category`);--> statement-breakpoint
CREATE TABLE `village_history_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`requested_by` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`village_id` integer NOT NULL,
	`village_history_id` integer,
	`overview` text,
	`source` text,
	FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`village_history_id`) REFERENCES `village_histories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `historical_event_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`requested_by` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`village_id` integer NOT NULL,
	`historical_event_id` integer,
	`title` text,
	`description` text,
	`event_year` integer,
	`source` text,
	FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`historical_event_id`) REFERENCES `historical_events`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `heritage_site_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`requested_by` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`village_id` integer NOT NULL,
	`heritage_site_id` integer,
	`name` text,
	`description` text,
	`type` text,
	`source` text,
	FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`heritage_site_id`) REFERENCES `heritage_sites`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `cultural_item_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`requested_by` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`village_id` integer NOT NULL,
	`cultural_item_id` integer,
	`name` text,
	`description` text,
	`category` text,
	`source` text,
	FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`cultural_item_id`) REFERENCES `cultural_items`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `village_history_request_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`decision` text NOT NULL,
	`requested_data` text,
	`previous_data` text,
	`requested_by` integer NOT NULL,
	`requested_at` integer NOT NULL,
	`reviewed_by` integer NOT NULL,
	`review_note` text,
	`reviewed_at` integer DEFAULT (unixepoch()) NOT NULL,
	`village_id` integer NOT NULL,
	`village_history_id` integer,
	FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `historical_event_request_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`decision` text NOT NULL,
	`requested_data` text,
	`previous_data` text,
	`requested_by` integer NOT NULL,
	`requested_at` integer NOT NULL,
	`reviewed_by` integer NOT NULL,
	`review_note` text,
	`reviewed_at` integer DEFAULT (unixepoch()) NOT NULL,
	`village_id` integer NOT NULL,
	`historical_event_id` integer,
	FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `heritage_site_request_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`decision` text NOT NULL,
	`requested_data` text,
	`previous_data` text,
	`requested_by` integer NOT NULL,
	`requested_at` integer NOT NULL,
	`reviewed_by` integer NOT NULL,
	`review_note` text,
	`reviewed_at` integer DEFAULT (unixepoch()) NOT NULL,
	`village_id` integer NOT NULL,
	`heritage_site_id` integer,
	FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `cultural_item_request_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`decision` text NOT NULL,
	`requested_data` text,
	`previous_data` text,
	`requested_by` integer NOT NULL,
	`requested_at` integer NOT NULL,
	`reviewed_by` integer NOT NULL,
	`review_note` text,
	`reviewed_at` integer DEFAULT (unixepoch()) NOT NULL,
	`village_id` integer NOT NULL,
	`cultural_item_id` integer,
	FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
