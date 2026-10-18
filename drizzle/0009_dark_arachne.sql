PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_village_names` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`village_id` integer NOT NULL,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`source` text,
	`created_at` integer DEFAULT (unixepoch()) NOT NULL,
	`updated_at` integer DEFAULT (unixepoch()) NOT NULL,
	FOREIGN KEY (`village_id`) REFERENCES `villages`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_village_names`("id", "village_id", "name", "type", "source", "created_at", "updated_at") SELECT "id", "village_id", "name", "type", "source", "created_at", "updated_at" FROM `village_names`;--> statement-breakpoint
DROP TABLE `village_names`;--> statement-breakpoint
ALTER TABLE `__new_village_names` RENAME TO `village_names`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `idx_village_names_village_id` ON `village_names` (`village_id`);