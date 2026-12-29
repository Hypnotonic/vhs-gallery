-- AlterTable
ALTER TABLE "Photo" ADD COLUMN     "wear" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "recordedWear" INTEGER NOT NULL DEFAULT 0;

-- Until now every look had one strength, the middle one
UPDATE "Photo" SET "wear" = 50, "recordedWear" = 50 WHERE "look" <> 'Original';
