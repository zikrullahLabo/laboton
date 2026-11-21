-- Additive authentication storage only. Legacy users/customers remain unchanged.
CREATE TABLE IF NOT EXISTS `labo_portal_sessions` (
  `id` VARCHAR(30) NOT NULL,
  `tokenHash` CHAR(64) NOT NULL,
  `ownerId` BIGINT NOT NULL,
  `ownerType` VARCHAR(10) NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `totpCounter` BIGINT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `labo_portal_sessions_tokenHash_key` (`tokenHash`),
  UNIQUE KEY `labo_portal_sessions_ownerType_ownerId_totpCounter_key` (`ownerType`, `ownerId`, `totpCounter`),
  KEY `labo_portal_sessions_expiresAt_idx` (`expiresAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
