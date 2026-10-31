CREATE INDEX `idx_village_locations_coords` ON `village_locations` (`latitude`,`longitude`);--> statement-breakpoint
CREATE INDEX `idx_neighboring_locations_village_id` ON `neighboring_locations` (`village_id`);--> statement-breakpoint
CREATE INDEX `idx_village_location_requests_village_id` ON `village_location_requests` (`village_id`);--> statement-breakpoint
CREATE INDEX `idx_village_location_history_village_id` ON `village_location_history` (`village_id`);--> statement-breakpoint
CREATE INDEX `idx_neighboring_location_requests_village_id` ON `neighboring_location_requests` (`village_id`);--> statement-breakpoint
CREATE INDEX `idx_neighboring_location_requests_neighbor_id` ON `neighboring_location_requests` (`neighboring_location_id`);--> statement-breakpoint
CREATE INDEX `idx_neighboring_location_history_village_id` ON `neighboring_location_history` (`village_id`);