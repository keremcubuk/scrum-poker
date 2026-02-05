/*
  Warnings:

  - A unique constraint covering the columns `[nameNormalized]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Task" ADD COLUMN "link" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN "nameNormalized" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_nameNormalized_key" ON "User"("nameNormalized");
