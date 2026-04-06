import { FastifyInstance } from 'fastify';
import { z } from 'zod';

const createOrderSchema = z.object({
  externalId: z.string().optional(),
  items: z.array(
    z.object({
      sku: z.string(),
      quantity: z.number().positive(),
      zoneId: z.string().uuid().optional(),
    })
  ),
  dueAt: z.string().datetime().optional(),
  customerTier: z.enum(['bronze', 'silver', 'gold', 'platinum']).default('bronze'),
  shippingMethod: z.string().optional(),
  totalValue: z.number().optional(),
});

const updateOrderSchema = z.object({
  status: z.enum(['pending', 'assigned', 'in_progress', 'completed', 'cancelled']).optional(),
  priorityScore: z.number().optional(),
  dueAt: z.string().datetime().optional(),
});

export async function orderRoutes(fastify: FastifyInstance) {
  // GET /api/v1/orders
  fastify.get('/', async (request, reply) => {
    const { status, limit = 50, offset = 0 } = request.query as {
      status?: string;
      limit?: number;
      offset?: number;
    };

    // TODO: Fetch from database with tenant isolation
    return {
      orders: [],
      total: 0,
      limit,
      offset,
    };
  });

  // POST /api/v1/orders
  fastify.post('/', async (request, reply) => {
    const body = createOrderSchema.parse(request.body);
    const tenantId = request.tenantId!;

    // TODO: Create order in database
    // - Calculate initial priority score
    // - Validate items exist in inventory
    // - Create order with tenant_id

    const order = {
      id: 'order-123',
      tenantId,
      externalId: body.externalId,
      status: 'pending',
      priorityScore: 0,
      items: body.items,
      dueAt: body.dueAt,
      createdAt: new Date().toISOString(),
    };

    return reply.status(201).send(order);
  });

  // GET /api/v1/orders/:id
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const tenantId = request.tenantId!;

    // TODO: Fetch order by id with tenant isolation
    return {
      id,
      tenantId,
      status: 'pending',
      items: [],
    };
  });

  // PATCH /api/v1/orders/:id
  fastify.patch('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const body = updateOrderSchema.parse(request.body);
    const tenantId = request.tenantId!;

    // TODO: Update order in database
    return {
      id,
      tenantId,
      ...body,
      updatedAt: new Date().toISOString(),
    };
  });

  // DELETE /api/v1/orders/:id
  fastify.delete('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const tenantId = request.tenantId!;

    // TODO: Soft delete order
    return reply.status(204).send();
  });

  // POST /api/v1/orders/sync
  fastify.post('/sync', async (request, reply) => {
    // TODO: Trigger sync with external WMS
    return {
      message: 'Sync initiated',
      syncId: 'sync-123',
    };
  });
}
