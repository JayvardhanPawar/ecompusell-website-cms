CREATE TABLE website_enquiries (request_id TEXT PRIMARY KEY NOT NULL, reference TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, payload TEXT NOT NULL, email_status TEXT NOT NULL DEFAULT 'not_configured', created_at TEXT NOT NULL);

--> statement-breakpoint
ALTER TABLE service_feedback ADD COLUMN extra TEXT NOT NULL DEFAULT '{}';
