import { FastifyInstance } from 'fastify';

export async function healthRoutes(fastify: FastifyInstance) {
  fastify.get('/', async (request, reply) => {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV,
      version: process.env.npm_package_version || '0.1.0',
    };
  });

  fastify.get('/detailed', async (request, reply) => {
    // TODO: Add database, redis, and AI service health checks
    return {
      status: 'ok',
      services: {
        api: 'healthy',
        database: 'pending',
        redis: 'pending',
        aiService: 'pending',
      },
      timestamp: new Date().toISOString(),
    };
  });
}
