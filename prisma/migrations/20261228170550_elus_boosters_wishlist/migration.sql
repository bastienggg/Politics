-- CreateEnum
CREATE TYPE "CardSet" AS ENUM ('FIGURES', 'DEPUTES', 'MAIRES');

-- CreateEnum
CREATE TYPE "BoosterKind" AS ENUM ('CLASSIQUE', 'FRANCE', 'ESPAGNE', 'ITALIE', 'ALLEMAGNE', 'ETATS_UNIS', 'ASSEMBLEE', 'MAIRIES');

-- AlterTable
ALTER TABLE "Booster" ADD COLUMN     "kind" "BoosterKind" NOT NULL DEFAULT 'CLASSIQUE';

-- AlterTable
ALTER TABLE "Personality" ADD COLUMN     "set" "CardSet" NOT NULL DEFAULT 'FIGURES';

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "notifyWishlist" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "seenNews" TEXT;

-- CreateTable
CREATE TABLE "WishlistItem" (
    "userId" TEXT NOT NULL,
    "personalityId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WishlistItem_pkey" PRIMARY KEY ("userId","personalityId")
);

-- CreateIndex
CREATE INDEX "WishlistItem_personalityId_idx" ON "WishlistItem"("personalityId");

-- AddForeignKey
ALTER TABLE "WishlistItem" ADD CONSTRAINT "WishlistItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WishlistItem" ADD CONSTRAINT "WishlistItem_personalityId_fkey" FOREIGN KEY ("personalityId") REFERENCES "Personality"("id") ON DELETE CASCADE ON UPDATE CASCADE;
