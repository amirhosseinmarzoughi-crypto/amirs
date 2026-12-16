ALTER TABLE "ClientProgram"
  ADD COLUMN "outcomeMetrics" JSONB,
  ADD COLUMN "measurementMethod" TEXT,
  ADD COLUMN "reviewPeriodDays" INTEGER,
  ADD COLUMN "minimumAdherencePercent" INTEGER,
  ADD COLUMN "agreementAcceptedAt" TIMESTAMP(3),
  ADD COLUMN "refundReviewStatus" TEXT NOT NULL DEFAULT 'NONE',
  ADD COLUMN "refundReviewReason" TEXT,
  ADD COLUMN "refundReviewDecision" TEXT,
  ADD COLUMN "refundReviewRequestedAt" TIMESTAMP(3),
  ADD COLUMN "refundReviewReviewedAt" TIMESTAMP(3);

ALTER TABLE "CheckIn"
  ADD COLUMN "metricValues" JSONB;

CREATE INDEX "ClientProgram_refundReviewStatus_updatedAt_idx"
  ON "ClientProgram"("refundReviewStatus", "updatedAt");
