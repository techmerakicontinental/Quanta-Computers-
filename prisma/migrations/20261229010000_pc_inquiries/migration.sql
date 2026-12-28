CREATE TABLE "PcInquiry" (
  "id" TEXT PRIMARY KEY, "name" TEXT NOT NULL, "phone" TEXT NOT NULL,
  "purpose" TEXT NOT NULL, "budget" TEXT NOT NULL, "timing" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'New', "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
ALTER TABLE "PcInquiry" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "PcInquiry" FROM anon, authenticated;
CREATE INDEX "PcInquiry_createdAt_idx" ON "PcInquiry"("createdAt");
CREATE INDEX "PcInquiry_phone_createdAt_idx" ON "PcInquiry"("phone","createdAt");
