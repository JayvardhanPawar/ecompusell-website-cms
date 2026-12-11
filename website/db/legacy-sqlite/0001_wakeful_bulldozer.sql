CREATE TABLE `service_feedback` (
	`request_id` text PRIMARY KEY NOT NULL,
	`reference` text NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`model` text DEFAULT '' NOT NULL,
	`ticket` text DEFAULT '' NOT NULL,
	`rating` integer NOT NULL,
	`message` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `service_feedback_reference_unique` ON `service_feedback` (`reference`);