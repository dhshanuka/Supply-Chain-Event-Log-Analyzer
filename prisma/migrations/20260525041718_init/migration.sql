-- CreateTable
CREATE TABLE "EventLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "uploadedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Event" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "logId" TEXT NOT NULL,
    "caseId" TEXT NOT NULL,
    "activity" TEXT NOT NULL,
    "timestamp" DATETIME NOT NULL,
    "cost" REAL NOT NULL DEFAULT 0.0,
    "resource" TEXT NOT NULL DEFAULT 'System',
    "additionalAttributes" TEXT NOT NULL DEFAULT '{}',
    CONSTRAINT "Event_logId_fkey" FOREIGN KEY ("logId") REFERENCES "EventLog" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "Event_logId_idx" ON "Event"("logId");

-- CreateIndex
CREATE INDEX "Event_caseId_idx" ON "Event"("caseId");

-- CreateIndex
CREATE INDEX "Event_timestamp_idx" ON "Event"("timestamp");
