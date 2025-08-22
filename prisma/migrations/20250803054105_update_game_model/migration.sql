/*
  Warnings:

  - You are about to drop the column `apiId` on the `Game` table. All the data in the column will be lost.
  - You are about to drop the column `releaseDate` on the `Game` table. All the data in the column will be lost.
  - You are about to drop the column `source` on the `Game` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[slug]` on the table `Game` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "Game_apiId_key";

-- AlterTable
ALTER TABLE "Game" DROP COLUMN "apiId",
DROP COLUMN "releaseDate",
DROP COLUMN "source",
ADD COLUMN     "background" TEXT,
ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "developers" TEXT[],
ADD COLUMN     "esrbRating" TEXT,
ADD COLUMN     "metacritic" INTEGER,
ADD COLUMN     "platforms" TEXT[],
ADD COLUMN     "publishers" TEXT[],
ADD COLUMN     "rating" DOUBLE PRECISION,
ADD COLUMN     "ratingsCount" INTEGER,
ADD COLUMN     "released" TIMESTAMP(3),
ADD COLUMN     "slug" TEXT,
ADD COLUMN     "updatedAt" TIMESTAMP(3),
ADD COLUMN     "website" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Game_slug_key" ON "Game"("slug");
