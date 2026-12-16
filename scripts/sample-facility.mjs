import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
const f = await p.facility.findFirst({ where: { status: "ACTIVE" } });
console.log(f?.id ?? "");
await p.$disconnect();
