import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const prisma = new PrismaClient({ adapter: new PrismaPg(process.env.DATABASE_URL!) });

const SIGNAL_ID = 'cmxos2q3p0004xgw2e955484o';

async function main() {
  const signal = await prisma.masterSignal.findUnique({ where: { id: SIGNAL_ID } });
  console.log('=== SINAL ===');
  console.dir(signal, { depth: null });

  const results = await prisma.signalProcessingResult.findMany({
    where: { signalId: SIGNAL_ID },
  });
  console.log('=== PROCESSAMENTO ===');
  console.dir(results, { depth: null });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
