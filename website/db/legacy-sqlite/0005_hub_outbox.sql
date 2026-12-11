CREATE TABLE hub_outbox (
 id text PRIMARY KEY NOT NULL,
 ticket text NOT NULL,
 payload text NOT NULL,
 status text NOT NULL DEFAULT 'pending',
 attempts integer NOT NULL DEFAULT 0,
 next_attempt integer NOT NULL DEFAULT 0,
 last_error text,
 created_at text NOT NULL,
 delivered_at text
);
--> statement-breakpoint
CREATE INDEX hub_outbox_pending ON hub_outbox(status,next_attempt,created_at);
