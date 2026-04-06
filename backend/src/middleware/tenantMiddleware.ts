import { FastifyRequest, FastifyReply } from 'fastify';
import { logger } from '../core/logger';

declare module 'fastify' {
  interface FastifyRequest {
    tenantId?: string;
  }
}

const PUBLIC_PATHS = ['/api/v1/auth/login', '/api/v1/auth/register', '/health'];

export async function tenantMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
) {
  // Skip tenant check for public paths
  if (PUBLIC_PATHS.some((path) => request.url.startsWith(path))) {
    return;
  }

  // Tenant ID from JWT (set by auth middleware)
  const tenantId = (request.user as any)?.tenantId;

  if (!tenantId) {
    logger.warn({ url: request.url }, 'Tenant ID missing from request');
    return reply.status(400).send({
      error: 'Bad Request',
      message: 'Tenant context required',
    });
  }

  request.tenantId = tenantId;

  // Add tenant to response headers for debugging
  reply.header('X-Tenant-ID', tenantId);
}
