CREATE TABLE `village_request_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`village_id` integer,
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
CREATE TABLE `village_name_request_history` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`village_id` integer NOT NULL,
	`village_name_id` integer,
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
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_village_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`village_id` integer,
	`current_name` text,
	`english_name` text,
	`governorate` text,
	`municipality` text,
	`name_meaning` text,
	`name_origin` text,
	`requested_by` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_village_requests`("id", "action", "village_id", "current_name", "english_name", "governorate", "municipality", "name_meaning", "name_origin", "requested_by", "created_at") SELECT "id", "action", "village_id", "current_name", "english_name", "governorate", "municipality", "name_meaning", "name_origin", "requested_by", "created_at" FROM `village_requests`;--> statement-breakpoint
DROP TABLE `village_requests`;--> statement-breakpoint
ALTER TABLE `__new_village_requests` RENAME TO `village_requests`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE TABLE `__new_village_name_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`action` text NOT NULL,
	`village_id` integer NOT NULL,
	`village_name_id` integer,
	`name` text,
	`type` text,
	`source` text,
	`requested_by` integer NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`village_name_id`) REFERENCES `village_names`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`requested_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_village_name_requests`("id", "action", "village_id", "village_name_id", "name", "type", "source", "requested_by", "created_at") SELECT "id", "action", "village_id", "village_name_id", "name", "type", "source", "requested_by", "created_at" FROM `village_name_requests`;--> statement-breakpoint
DROP TABLE `village_name_requests`;--> statement-breakpoint
ALTER TABLE `__new_village_name_requests` RENAME TO `village_name_requests`;