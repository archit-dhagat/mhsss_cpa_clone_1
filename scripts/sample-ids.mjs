import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();

const a = await p.application.findFirst({ where: { status: "UNDER_REVIEW" } });
const bc = await p.backgroundCheck.findFirst({ where: { outcome: "UNSATISFACTORY" } });
const aa = await p.adverseAction.findFirst({ where: { resolvedAt: null } });
const qr = await p.qualityPortfolio.findFirst({ where: { status: "RATED" } });
const c = await p.capsApplication.findFirst({ where: { status: "APPROVED" } });

console.log("app:" + a?.id);
console.log("bc:" + bc?.id);
console.log("aa:" + aa?.id);
console.log("qr:" + qr?.id);
console.log("caps:" + c?.id);
await p.$disconnect();
