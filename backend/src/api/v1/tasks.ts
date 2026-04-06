import { FastifyInstance } from 'fastify';

export async function taskRoutes(fastify: FastifyInstance) {
  fastify.get('/', async (request, reply) => {
    // TODO: Fetch tasks for tenant
    return { tasks: [] };
  });

  fastify.post('/', async (request, reply) => {
    // TODO: Create manual task
    return reply.status(201).send({ message: 'Task created' });
  });

  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    return { id };
  });

  fastify.patch('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    // TODO: Update task status
    return { id, message: 'Task updated' };
  });

  fastify.post('/:id/complete', async (request, reply) => {
    const { id } = request.params as { id: string };
    // TODO: Mark task complete, record actual duration
    return { id, message: 'Task completed' };
  });
}
