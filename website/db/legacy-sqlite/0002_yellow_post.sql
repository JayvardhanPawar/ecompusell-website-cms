CREATE TABLE `career_applications` (
	`request_id` text PRIMARY KEY NOT NULL,
	`reference` text NOT NULL,
	`payload` text NOT NULL,
	`cv_key` text NOT NULL,
	`cv_name` text NOT NULL,
	`email_status` text DEFAULT 'not_configured' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `career_applications_reference_unique` ON `career_applications` (`reference`);