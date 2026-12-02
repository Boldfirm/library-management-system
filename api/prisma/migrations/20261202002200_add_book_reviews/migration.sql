-- Backfill any null comments before enforcing NOT NULL
UPDATE "Review" SET "comment" = '' WHERE "comment" IS NULL;

-- AlterTable
ALTER TABLE "Review" ALTER COLUMN "rating" DROP DEFAULT,
ALTER COLUMN "comment" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Review_userId_bookId_key" ON "Review"("userId", "bookId");
