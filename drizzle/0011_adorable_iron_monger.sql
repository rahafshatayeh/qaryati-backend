CREATE TABLE `village_location_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`village_id` integer NOT NULL,
	`latitude` real,
	`longitude` real,
	`coordinates_source` text,
	`location_summary` text,
	`terrain` text,
	`access_description` text,
	`elevation_meters` real,
	`land_area_dunums` real,
	`measurements_source` text,
	`requested_by` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_village_location_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`village_id` integer NOT NULL,
	`decision` text NOT NULL,
	`requested_data` text,
	`previous_data` text,
	`requested_by` integer NOT NULL,
	`requested_at` integer NOT NULL,
	`reviewed_by` integer NOT NULL,
	`review_note` text,
	`reviewed_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
DROP TABLE `village_location_history`;--> statement-breakpoint
ALTER TABLE `__new_village_location_history` RENAME TO `village_location_history`;--> statement-breakpoint
PRAGMA foreign_keys=ON;