import { createHmac, randomUUID } from 'node:crypto';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    url:      { type: 'string', default: process.env.SIGNAL_TEST_URL ?? 'http://localhost:3000/api/v1/signals' },
    master:   { type: 'string', default: process.env.SIGNAL_TEST_MASTER_ID },
    secret:   { type: 'string', default: process.env.SIGNAL_TEST_SECRET },
    symbol:   { type: 'string', default: 'XAUUSD' },
    price:    { type: 'string', default: '2650.5' },
    robot:    { type: 'string', default: 'ROBO_TESTE' },
    strategy: { type: 'string', default: 'ESTRATEGIA_TESTE' },
  },
});

if (!values.master || !values.secret) {
  console.error('Uso: npm run test:signal -- --master <ID> --secret <SECRET> [--url ...] [--symbol ...]');
  process.exit(1);
}

const body = {
  masterAccountId: values.master,
  robotId: values.robot,
  strategyId: values.strategy,
  magicNumber: 123456,
  masterTicketId: Math.floor(Date.now() / 1000),
  eventType: 'OPEN',
  eventSeq: 1,
  symbol: values.symbol,
  direction: 'BUY',
  masterLot: 0.01,
  masterPrice: Number(values.price),
  stopLoss: null,
  takeProfit: null,
};

const raw   = Buffer.from(JSON.stringify(body), 'utf8');
const ts    = String(Date.now());
const nonce = randomUUID().replace(/-/g, '');
const sig   = createHmac('sha256', values.secret).update(`${ts}.${nonce}.`).update(raw).digest('hex');

const hints: Record<number, string> = {
  202: '✅ API OK — se o EA falha, o problema está no EA',
  200: 'ℹ️ Duplicado (ticket já enviado)',
  400: '❌ Campo inválido ou sobrando no JSON',
  401: '❌ Master inexistente/inativo, secret errado ou relógio fora de 60s',
  409: '❌ Conflito de eventSeq',
  503: '❌ Redis ou banco fora do ar',
};

try {
  const r = await fetch(values.url!, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-master-id': values.master,
      'x-signal-timestamp': ts,
      'x-signal-nonce': nonce,
      'x-signal-signature': sig,
    },
    body: raw,
  });
  console.log(`HTTP ${r.status}`, await r.text());
  console.log(hints[r.status] ?? 'Resposta inesperada');
  process.exit(r.status === 202 ? 0 : 1);
} catch (e) {
  console.error('❌ Falha de conexão — API desligada ou URL errada:', (e as Error).message);
  process.exit(1);
}
