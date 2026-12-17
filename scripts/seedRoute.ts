import 'dotenv/config';
import { PrismaClient, BrokerType, InstrumentType, RobotMode } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const prisma = new PrismaClient({ adapter: new PrismaPg(process.env.DATABASE_URL!) });


async function main() {
    const master = await prisma.master.findUniqueOrThrow({ where: { externalId: 'MASTER-1' } });

    const client = await prisma.client.upsert({
        where: { externalId: 'CLIENT-1' },
        update: {},
        create: { externalId: 'CLIENT-1', name: 'Cliente Teste' },
    });

    const account = await prisma.brokerAccount.upsert({
        where: { clientId_accountNumber: { clientId: client.id, accountNumber: 'MOCK-0001' } },
        update: { active: true },
        create: {
            clientId: client.id,
            broker: BrokerType.MOCK,
            accountNumber: 'MOCK-0001',
            balance: 10000, equity: 10000, freeMargin: 10000, usedMargin: 0,
        },
    });

    const robot = await prisma.robot.upsert({
        where: { externalId: 'CLIENT-ROBOT-1' },
        update: { status: RobotMode.ON },
        create: {
            externalId: 'CLIENT-ROBOT-1',
            clientId: client.id,
            name: 'Robô Cliente 1',
            configuredVolume: 0.01,
            status: RobotMode.ON,
        },
    });

    const asset = await prisma.universalAsset.upsert({
        where: { code: 'XAUUSD' },
        update: { active: true },
        create: { code: 'XAUUSD', displayName: 'Ouro / Dólar' },
    });

    await prisma.masterAssetMapping.upsert({
        where: { masterId_normalizedSourceSymbol: { masterId: master.id, normalizedSourceSymbol: 'XAUUSD' } },
        update: { active: true, universalAssetId: asset.id, masterContractSizeOverride: 100 },
        create: {
            masterId: master.id,
            sourceSymbol: 'XAUUSD',
            normalizedSourceSymbol: 'XAUUSD',
            universalAssetId: asset.id,
            instrumentType: InstrumentType.CFD,
            masterContractSizeOverride: 100,
        },
    });



    await prisma.brokerAssetMapping.upsert({
        where: { brokerAccountId_universalAssetId: { brokerAccountId: account.id, universalAssetId: asset.id } },
        update: { active: true },
        create: {
            brokerAccountId: account.id,
            universalAssetId: asset.id,
            brokerSymbol: 'XAUUSD',
            normalizedBrokerSymbol: 'XAUUSD',
            instrumentType: InstrumentType.CFD,
            contractSize: 100,
        },
    });

    await prisma.copyTradingRoute.upsert({
        where: {
            masterId_sourceRobotId_strategyId_brokerAccountId: {
                masterId: master.id,
                sourceRobotId: 'ROBOT-1-1',
                strategyId: 'STRAT-1-1-1',
                brokerAccountId: account.id,
            },
        },
        update: { active: true },
        create: {
            masterId: master.id,
            sourceRobotId: 'ROBOT-1-1',
            strategyId: 'STRAT-1-1-1',
            clientId: client.id,
            brokerAccountId: account.id,
            robotId: robot.id,
        },
    });

    console.log('Rota criada:', { master: master.id, account: account.id, asset: asset.id });
}

main().catch(console.error).finally(() => prisma.$disconnect());
