/*
  Warnings:

  - The primary key for the `GameGenre` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id` on the `GameGenre` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "GameGenre" DROP CONSTRAINT "GameGenre_gameId_fkey";

-- DropIndex
DROP INDEX "GameGenre_gameId_genreId_key";

-- AlterTable
ALTER TABLE "GameGenre" DROP CONSTRAINT "GameGenre_pkey",
DROP COLUMN "id",
ADD CONSTRAINT "GameGenre_pkey" PRIMARY KEY ("gameId", "genreId");

-- AddForeignKey
ALTER TABLE "GameGenre" ADD CONSTRAINT "GameGenre_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;
