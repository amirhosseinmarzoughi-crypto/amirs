-- Link verified Neon Auth identities to client records and owned orders.
-- Existing rows are preserved. Anonymous orders remain unlinked.
ALTER TABLE "User" ALTER COLUMN "phone" DROP NOT NULL;
ALTER TABLE "User" ADD COLUMN "authUserId" TEXT;
CREATE UNIQUE INDEX "User_authUserId_key" ON "User"("authUserId");

ALTER TABLE "ManualOrder" ADD COLUMN "accountUserId" TEXT;
CREATE INDEX "ManualOrder_accountUserId_createdAt_idx"
  ON "ManualOrder"("accountUserId", "createdAt");
ALTER TABLE "ManualOrder"
  ADD CONSTRAINT "ManualOrder_accountUserId_fkey"
  FOREIGN KEY ("accountUserId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
