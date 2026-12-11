-- Hostinger MySQL 8 / MariaDB 10.6+. Fresh database; no destructive migration statements.

CREATE TABLE IF NOT EXISTS `career_applications` (
  `request_id` VARCHAR(255) NOT NULL,
  `reference` VARCHAR(255) NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `cv_key` LONGTEXT NOT NULL,
  `cv_name` LONGTEXT NOT NULL,
  `email_status` VARCHAR(255) NOT NULL DEFAULT 'not_configured',
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`request_id`),
  UNIQUE KEY `career_applications_reference_unique` (`reference`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `cms_accounts` (
  `id` VARCHAR(255) NOT NULL,
  `username` VARCHAR(255) NOT NULL,
  `name` LONGTEXT NOT NULL,
  `role` LONGTEXT NOT NULL,
  `salt` LONGTEXT NOT NULL,
  `hash` LONGTEXT NOT NULL,
  `must_change` BIGINT NOT NULL,
  `disabled` BIGINT NOT NULL,
  `revision` BIGINT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `cms_accounts_username_unique` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `cms_audit` (
  `id` VARCHAR(255) NOT NULL,
  `actor` LONGTEXT NOT NULL,
  `action` LONGTEXT NOT NULL,
  `target` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `cms_documents` (
  `key` VARCHAR(255) NOT NULL,
  `kind` LONGTEXT NOT NULL,
  `label` LONGTEXT NOT NULL,
  `draft` LONGTEXT NOT NULL,
  `published` LONGTEXT NULL,
  `version` BIGINT NOT NULL,
  `status` LONGTEXT NOT NULL,
  `updated_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `cms_limits` (
  `key` VARCHAR(255) NOT NULL,
  `count` BIGINT NOT NULL,
  `expires` BIGINT NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `cms_media` (
  `id` VARCHAR(255) NOT NULL,
  `name` LONGTEXT NOT NULL,
  `mime` LONGTEXT NOT NULL,
  `actor` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `cms_revisions` (
  `id` VARCHAR(255) NOT NULL,
  `document_key` LONGTEXT NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `actor` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `cms_sessions` (
  `hash` VARCHAR(255) NOT NULL,
  `account_id` LONGTEXT NOT NULL,
  `revision` BIGINT NOT NULL,
  `expires` BIGINT NOT NULL,
  `last_seen` BIGINT NOT NULL,
  PRIMARY KEY (`hash`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `hub_outbox` (
  `id` VARCHAR(255) NOT NULL,
  `ticket` LONGTEXT NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `status` VARCHAR(255) NOT NULL DEFAULT 'pending',
  `attempts` BIGINT NOT NULL DEFAULT 0,
  `next_attempt` BIGINT NOT NULL DEFAULT 0,
  `last_error` LONGTEXT NULL,
  `created_at` VARCHAR(255) NOT NULL,
  `delivered_at` LONGTEXT NULL,
  PRIMARY KEY (`id`),
  KEY `hub_outbox_pending` (`status`,`next_attempt`,`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `service_feedback` (
  `request_id` VARCHAR(255) NOT NULL,
  `reference` VARCHAR(255) NOT NULL,
  `name` LONGTEXT NOT NULL,
  `email` LONGTEXT NOT NULL,
  `model` VARCHAR(255) NOT NULL DEFAULT '',
  `ticket` VARCHAR(255) NOT NULL DEFAULT '',
  `rating` BIGINT NOT NULL,
  `message` LONGTEXT NOT NULL,
  `created_at` LONGTEXT NOT NULL,
  `extra` LONGTEXT NOT NULL DEFAULT ('{}'),
  PRIMARY KEY (`request_id`),
  UNIQUE KEY `service_feedback_reference_unique` (`reference`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `support_files` (
  `object_key` VARCHAR(255) NOT NULL,
  `request_id` LONGTEXT NOT NULL,
  `filename` LONGTEXT NOT NULL,
  `mime` LONGTEXT NOT NULL,
  `size` BIGINT NOT NULL,
  PRIMARY KEY (`object_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `support_rate_limits` (
  `key` VARCHAR(255) NOT NULL,
  `count` BIGINT NOT NULL,
  `expires` BIGINT NOT NULL,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `support_tickets` (
  `request_id` VARCHAR(255) NOT NULL,
  `ticket` VARCHAR(255) NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `status` LONGTEXT NOT NULL,
  `email_status` VARCHAR(255) NOT NULL DEFAULT 'not_configured',
  `attachment_count` BIGINT NOT NULL DEFAULT 0,
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`request_id`),
  UNIQUE KEY `support_tickets_ticket_unique` (`ticket`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `warranty_requests` (
  `request_id` VARCHAR(255) NOT NULL,
  `reference` VARCHAR(255) NOT NULL,
  `kind` LONGTEXT NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `status` VARCHAR(255) NOT NULL DEFAULT 'pending_review',
  `email_status` VARCHAR(255) NOT NULL DEFAULT 'not_configured',
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`request_id`),
  UNIQUE KEY `warranty_requests_reference_unique` (`reference`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS `website_enquiries` (
  `request_id` VARCHAR(255) NOT NULL,
  `reference` VARCHAR(255) NOT NULL,
  `kind` LONGTEXT NOT NULL,
  `payload` LONGTEXT NOT NULL,
  `email_status` VARCHAR(255) NOT NULL DEFAULT 'not_configured',
  `created_at` LONGTEXT NOT NULL,
  PRIMARY KEY (`request_id`),
  UNIQUE KEY `website_enquiries_reference_unique` (`reference`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;

CREATE TABLE IF NOT EXISTS download_assets (
 id VARCHAR(255) PRIMARY KEY, object_key VARCHAR(255) NOT NULL, name VARCHAR(255) NOT NULL, kind VARCHAR(20) NOT NULL, salt VARCHAR(64) NOT NULL, code_hash VARCHAR(128) NOT NULL, created_by VARCHAR(255) NOT NULL, created_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
