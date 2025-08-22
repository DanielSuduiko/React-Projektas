/*
  Warnings:

  - You are about to drop the column `icon` on the `Achievement` table. All the data in the column will be lost.
  - You are about to drop the column `title` on the `Achievement` table. All the data in the column will be lost.
  - Made the column `description` on table `Achievement` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "Achievement" DROP CONSTRAINT "Achievement_gameId_fkey";

-- AlterTable
ALTER TABLE "Achievement" DROP COLUMN "icon",
DROP COLUMN "title",
ADD COLUMN     "name" TEXT NOT NULL DEFAULT 'Unknown',
ALTER COLUMN "description" SET NOT NULL;

-- AddForeignKey
ALTER TABLE "Achievement" ADD CONSTRAINT "Achievement_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE CASCADE ON UPDATE CASCADE;
