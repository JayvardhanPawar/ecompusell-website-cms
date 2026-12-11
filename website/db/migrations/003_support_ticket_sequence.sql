-- Add a transactional sequence for new public support tickets.
-- Existing tickets are preserved; the next number follows any existing CWC-NNN values.
CREATE TABLE IF NOT EXISTS support_ticket_counter (
  id TINYINT NOT NULL PRIMARY KEY,
  last_number BIGINT UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

INSERT INTO support_ticket_counter (id, last_number)
SELECT 1, COALESCE(MAX(CASE WHEN ticket REGEXP '^CWC-[0-9]+$' THEN CAST(SUBSTRING(ticket, 5) AS UNSIGNED) ELSE 0 END), 0)
FROM support_tickets
ON DUPLICATE KEY UPDATE last_number = GREATEST(last_number, VALUES(last_number));
