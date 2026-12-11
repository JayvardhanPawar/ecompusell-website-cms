-- Normalized website warranty records. Existing content is preserved.
CREATE TABLE IF NOT EXISTS `warranty_records` (
  `serial` VARCHAR(100) NOT NULL,
  `draft_purchase_date` DATE NULL,
  `draft_warranty_date` DATE NULL,
  `published_purchase_date` DATE NULL,
  `published_warranty_date` DATE NULL,
  `updated_by` VARCHAR(255) NOT NULL DEFAULT '',
  `updated_at` VARCHAR(40) NOT NULL,
  PRIMARY KEY (`serial`),
  KEY `warranty_records_expiry` (`published_warranty_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin;
