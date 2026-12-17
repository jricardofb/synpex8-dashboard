import { PrismaClient } from '@prisma/client';
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { encryptMasterSecret } from '../src/signals/security.js';

const prisma = new PrismaClient({ adapter: new PrismaPg(process.env.DATABASE_URL!) });

//const prisma = new PrismaClient();

async function main() {
  const externalId = 'MASTER-1';
  const secret = process.env.SEED_MASTER_SECRET ?? 'dev-master-secret-1';
  if (process.env.NODE_ENV === 'production' && !process.env.SEED_MASTER_SECRET) {
    throw new Error('SEED_MASTER_SECRET obrigatório em produção');
  }
  const key = process.env.MASTER_SECRET_ENCRYPTION_KEY;

  if (!key) throw new Error('MASTER_SECRET_ENCRYPTION_KEY não definida no .env');

  const encryptedSecret = encryptMasterSecret(secret, key, externalId);

  const master = await prisma.master.upsert({
    where: { externalId },
    update: { active: true, encryptedSecret },
    create: { externalId, active: true, encryptedSecret },
  });

  console.log('Master pronto:', master.id);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
