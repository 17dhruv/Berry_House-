import { FastifyInstance } from 'fastify';

export async function workerRoutes(fastify: FastifyInstance) {
  fastify.get('/', async (request, reply) => {
    // TODO: Fetch workers for tenant
    return { workers: [] };
  });

  fastify.post('/', async (request, reply) => {
    // TODO: Create worker
    return reply.status(201).send({ message: 'Worker created' });
  });

  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    // TODO: Fetch worker by id
    return { id };
  });

  fastify.patch('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    // TODO: Update worker
    return { id, message: 'Worker updated' };
  });
}
