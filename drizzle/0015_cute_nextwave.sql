CREATE TABLE `economic_activities` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `economic_activities_name_unique` ON `economic_activities` (`name`);--> statement-breakpoint
CREATE TABLE `village_economic_activities` (
	`village_id` integer NOT NULL,
	`activity_id` integer NOT NULL,
	`description` text,
	`source` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	PRIMARY KEY(`village_id`, `activity_id`),
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`activity_id`) REFERENCES `economic_activities`(`id`) ON UPDATE no action ON DELETE cascade
);
