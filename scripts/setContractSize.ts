// scripts/setContractSize.ts
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const prisma = new PrismaClient({ adapter: new PrismaPg(process.env.DATABASE_URL!) });

async function main() {
  const schema = readFileSync('prisma/schema.prisma', 'utf8');
  const blocks = [...schema.matchAll(/model\s+(\w+)\s*\{([\s\S]*?)\n\}/g)];
  const find = (re: RegExp) => blocks.find(b => re.test(b[2]))![1];
  const camel = (s: string) => s[0].toLowerCase() + s.slice(1);

  const masterName = find(/masterContractSizeOverride/);
  const brokerName = find(/normalizedBrokerSymbol/);
  const master = (prisma as any)[camel(masterName)];
  const broker = (prisma as any)[camel(brokerName)];
  console.log('Models:', masterName, '/', brokerName);

  const r = await master.updateMany({
    where: { normalizedSourceSymbol: 'XAUUSD' },
    data: { masterContractSizeOverride: 100 },
  });
  console.log('Master atualizados:', r.count);

  console.dir(await broker.findMany({
    where: { normalizedBrokerSymbol: { contains: 'XAU' } },
    select: { brokerSymbol: true, contractSize: true, conversionMode: true, active: true },
  }), { depth: null });
}

main().catch(console.error).finally(() => prisma.$disconnect());
