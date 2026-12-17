-- CreateEnum
CREATE TYPE "Country" AS ENUM ('FRANCE', 'ESPAGNE', 'ITALIE', 'ALLEMAGNE', 'ETATS_UNIS');

-- AlterTable
ALTER TABLE "Personality" ADD COLUMN     "country" "Country" NOT NULL DEFAULT 'FRANCE';

-- CreateIndex
CREATE INDEX "Personality_country_idx" ON "Personality"("country");
