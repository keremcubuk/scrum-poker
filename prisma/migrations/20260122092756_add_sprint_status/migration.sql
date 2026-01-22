-- CreateTable
CREATE TABLE "SprintStatus" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'current',
    "isVotingComplete" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" DATETIME NOT NULL
);
