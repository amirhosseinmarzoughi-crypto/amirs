-- Link verified Neon Auth identities to client records and owned orders.
-- Existing rows are preserved. Anonymous orders remain unlinked.
ALTER TABLE "User" ALTER COLUMN "phone" DROP NOT NULL;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "authUserId" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "User_authUserId_key" ON "User"("authUserId");

ALTER TABLE "ManualOrder" ADD COLUMN IF NOT EXISTS "accountUserId" TEXT;
CREATE INDEX IF NOT EXISTS "ManualOrder_accountUserId_createdAt_idx"
  ON "ManualOrder"("accountUserId", "createdAt");
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ManualOrder_accountUserId_fkey') THEN
    ALTER TABLE "ManualOrder"
      ADD CONSTRAINT "ManualOrder_accountUserId_fkey"
      FOREIGN KEY ("accountUserId") REFERENCES "User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
