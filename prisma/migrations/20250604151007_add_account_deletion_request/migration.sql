CREATE TYPE "AccountDeletionStatus" AS ENUM ('PENDING', 'CANCELED', 'COMPLETED');

CREATE TABLE "account_deletion_requests" (
    "id" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "status" "AccountDeletionStatus" NOT NULL DEFAULT 'PENDING',
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scheduledDeletionDate" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),
    "canceledAt" TIMESTAMP(3),
    CONSTRAINT "account_deletion_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "account_deletion_requests_userId_idx" ON "account_deletion_requests"("userId");
CREATE INDEX "account_deletion_requests_status_idx" ON "account_deletion_requests"("status");

ALTER TABLE "account_deletion_requests" ADD CONSTRAINT "account_deletion_requests_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
