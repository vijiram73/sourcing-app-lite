-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_SourcingEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "budget" REAL,
    "dueDate" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "currentRound" INTEGER NOT NULL DEFAULT 1,
    "vendorCount" INTEGER NOT NULL DEFAULT 0,
    "totalValue" REAL NOT NULL DEFAULT 0.0
);
INSERT INTO "new_SourcingEvent" ("budget", "createdAt", "currentRound", "description", "dueDate", "id", "status", "title", "type") SELECT "budget", "createdAt", "currentRound", "description", "dueDate", "id", "status", "title", "type" FROM "SourcingEvent";
DROP TABLE "SourcingEvent";
ALTER TABLE "new_SourcingEvent" RENAME TO "SourcingEvent";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
