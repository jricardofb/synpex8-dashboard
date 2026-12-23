import { timingSafeEqual, createHash } from 'node:crypto';
import type { FastifyReply, FastifyRequest } from 'fastify';

const PUBLIC_ROUTES = new Set([
  'POST /api/v1/signals',
  'GET /api/v1/health',
]);

const hash = (v: string) => createHash('sha256').update(v).digest();

export function adminAuthHook(adminToken: string) {
  const expected = hash(adminToken);

  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (request.method === 'OPTIONS') return;

    const path = request.url.split('?')[0];
    if (!path.startsWith('/api/v1/')) return;
    if (PUBLIC_ROUTES.has(`${request.method} ${path}`)) return;

    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : '';

    if (!token || !timingSafeEqual(hash(token), expected)) {
      return reply.code(401).send({ error: 'UNAUTHORIZED' });
    }
  };
}
