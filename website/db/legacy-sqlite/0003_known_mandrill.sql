CREATE TABLE `warranty_requests` (
	`request_id` text PRIMARY KEY NOT NULL,
	`reference` text NOT NULL,
	`kind` text NOT NULL,
	`payload` text NOT NULL,
	`status` text DEFAULT 'pending_review' NOT NULL,
	`email_status` text DEFAULT 'not_configured' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `warranty_requests_reference_unique` ON `warranty_requests` (`reference`);