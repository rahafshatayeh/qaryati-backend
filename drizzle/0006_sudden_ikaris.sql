CREATE INDEX `idx_villages_governorate` ON `villages` (`governorate`);--> statement-breakpoint
CREATE INDEX `idx_villages_current_name` ON `villages` (`current_name`);--> statement-breakpoint
CREATE INDEX `idx_village_names_village_id` ON `village_names` (`village_id`);