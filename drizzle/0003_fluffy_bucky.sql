CREATE TABLE `village_locations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`village_id` integer NOT NULL,
	`latitude` real NOT NULL,
	`longitude` real NOT NULL,
	`coordinates_source` text NOT NULL,
	`location_summary` text NOT NULL,
	`terrain` text,
	`access_description` text,
	`elevation_meters` real,
	`land_area_dunums` real,
	`measurements_source` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `village_locations_village_id_unique` ON `village_locations` (`village_id`);--> statement-breakpoint
CREATE TABLE `neighboring_locations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`village_id` integer NOT NULL,
	`neighbor_name` text NOT NULL,
	`neighbor_type` text,
	`direction` text,
	`distance_km` real,
	`source_info` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade
);
