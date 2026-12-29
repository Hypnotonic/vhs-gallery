-- AlterTable
ALTER TABLE "Photo" ALTER COLUMN "wear" SET DEFAULT 50,
ALTER COLUMN "recordedWear" SET DEFAULT 50;

-- The knob now turns the effects of the television too, and the middle is the
-- way everything looked before; photos without a look started from 0
UPDATE "Photo" SET "wear" = 50 + "wear" / 2, "recordedWear" = 50 WHERE "look" = 'Original';
