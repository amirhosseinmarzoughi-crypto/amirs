-- Add the manual card-transfer order tables.
-- These tables were provisioned on the Neon primary branch on 2026-12-12.
-- IF NOT EXISTS makes this migration safe for the already-provisioned database.

CREATE TABLE IF NOT EXISTS "ManualOrder" (
  "id" TEXT NOT NULL,
  "orderNumber" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "email" TEXT,
  "birthDate" TIMESTAMP(3),
  "guardianPhone" TEXT,
  "guardianConsentAt" TIMESTAMP(3),
  "privacyConsentAt" TIMESTAMP(3),
  "programName" TEXT NOT NULL,
  "programKind" TEXT NOT NULL,
  "durationMonths" INTEGER,
  "message" TEXT,
  "amountToman" BIGINT,
  "status" TEXT NOT NULL DEFAULT 'REQUESTED',
  "payerName" TEXT,
  "trackingCode" TEXT,
  "paidAt" TIMESTAMP(3),
  "approvedAt" TIMESTAMP(3),
  "deliveredAt" TIMESTAMP(3),
  "adminNote" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ManualOrder_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ManualOrder_orderNumber_key"
  ON "ManualOrder"("orderNumber");
CREATE INDEX IF NOT EXISTS "ManualOrder_status_createdAt_idx"
  ON "ManualOrder"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "ManualOrder_phone_createdAt_idx"
  ON "ManualOrder"("phone", "createdAt");

CREATE TABLE IF NOT EXISTS "BankSettings" (
  "id" TEXT NOT NULL,
  "bankName" TEXT,
  "cardNumber" TEXT,
  "cardHolder" TEXT,
  "instructionsFa" TEXT,
  "instructionsEn" TEXT,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BankSettings_pkey" PRIMARY KEY ("id")
);
