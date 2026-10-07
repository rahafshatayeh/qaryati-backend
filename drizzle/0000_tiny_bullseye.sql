CREATE TABLE `villages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`region` text NOT NULL,
	`population` integer DEFAULT 0,
	`created_at` text DEFAULT CURRENT_TIMESTAMP
);
