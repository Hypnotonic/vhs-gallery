-- AlterEnum
ALTER TYPE "Genre" RENAME VALUE 'Random' TO 'Other';

-- CreateEnum
CREATE TYPE "Sleeve" AS ENUM ('Cassette', 'Blank', 'Stripes', 'Rainbow', 'Sunset', 'Bars', 'Shapes', 'Static', 'Fade', 'Rental');

-- CreateEnum
CREATE TYPE "Keeper" AS ENUM ('Server', 'Device');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "keeper" "Keeper";

-- AlterTable
ALTER TABLE "Tape" ADD COLUMN     "sleeve" "Sleeve" NOT NULL DEFAULT 'Cassette';

-- AlterTable
ALTER TABLE "Photo" ADD COLUMN     "local" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Song" ADD COLUMN     "local" BOOLEAN NOT NULL DEFAULT false;

-- Until now the last digit of the id decided which tapes stood in a sleeve
UPDATE "Tape" SET "sleeve" = 'Blank' WHERE right("id"::text, 1) IN ('0', '2', '4', '6', '8', 'a', 'c', 'e');

-- Whoever has photos or music already keeps them on the server
UPDATE "User" SET "keeper" = 'Server' WHERE "id" IN (
  SELECT t."userId" FROM "Tape" t WHERE EXISTS (SELECT 1 FROM "Photo" p WHERE p."tapeId" = t."id")
     OR EXISTS (SELECT 1 FROM "Song" s WHERE s."tapeId" = t."id")
);
