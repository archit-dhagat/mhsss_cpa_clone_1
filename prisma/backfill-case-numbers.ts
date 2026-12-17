// One-off, re-runnable: give licence applications that have no case number
// one (CPA-LC-YYYY-NNNN, by created date). Run: npx tsx prisma/backfill-case-numbers.ts
import { PrismaClient } from "@prisma/client";
import { backfillLicenceCaseNumbers } from "../src/lib/case-number";

const prisma = new PrismaClient();

backfillLicenceCaseNumbers(prisma)
  .then((n) => console.log(`Licence case numbers assigned: ${n}`))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
