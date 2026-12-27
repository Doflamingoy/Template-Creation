-- CreateTable
CREATE TABLE "SavedSite" (
    "id" TEXT NOT NULL,
    "editKeyHash" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SavedSite_pkey" PRIMARY KEY ("id")
);

