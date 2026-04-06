import { FastifyInstance } from 'fastify';
import { z } from 'zod';

const calculatePrioritySchema = z.object({
  order: z.object({
    items: z.array(
      z.object({
        sku: z.string(),
        quantity: z.number(),
      })
    ),
    dueAt: z.string().datetime().optional(),
    customerTier: z.enum(['bronze', 'silver', 'gold', 'platinum']),
    shippingMethod: z.string().optional(),
    totalValue: z.number().optional(),
  }),
});

// Priority weights (configurable)
const WEIGHTS = {
  DUE_DATE: 0.4,
  CUSTOMER_TIER: 0.25,
  TOTAL_VALUE: 0.2,
  SHIPPING_METHOD: 0.15,
};

// Customer tier scores
const TIER_SCORES = {
  bronze: 1,
  silver: 2,
  gold: 3,
  platinum: 4,
};

// Shipping urgency scores
const SHIPPING_SCORES = {
  standard: 1,
  express: 2,
  'same-day': 3,
  'next-day': 2.5,
};

export async function priorityRoutes(fastify: FastifyInstance) {
  // POST /api/v1/priority/calculate
  fastify.post('/calculate', async (request, reply) => {
    const { order } = calculatePrioritySchema.parse(request.body);

    // Calculate priority score (0-100)
    const priorityScore = calculatePriorityScore(order);

    return {
      orderId: order.id || 'unknown',
      priorityScore,
      breakdown: {
        dueDateScore: calculateDueDateScore(order.dueAt),
        customerTierScore: TIER_SCORES[order.customerTier],
        totalValueScore: calculateValueScore(order.totalValue),
        shippingScore: order.shippingMethod ? SHIPPING_SCORES[order.shippingMethod] || 1 : 1,
      },
      timestamp: new Date().toISOString(),
    };
  });

  // GET /api/v1/priority/weights
  fastify.get('/weights', async (request, reply) => {
    return { weights: WEIGHTS };
  });

  // PATCH /api/v1/priority/weights (admin only)
  fastify.patch('/weights', async (request, reply) => {
    const body = request.body as Record<string, number>;
    // TODO: Update weights in database
    return {
      message: 'Weights updated',
      weights: { ...WEIGHTS, ...body },
    };
  });
}

function calculatePriorityScore(order: any): number {
  const dueDateScore = calculateDueDateScore(order.dueAt);
  const customerScore = TIER_SCORES[order.customerTier] || 1;
  const valueScore = calculateValueScore(order.totalValue);
  const shippingScore = order.shippingMethod ? SHIPPING_SCORES[order.shippingMethod] || 1 : 1;

  // Weighted score normalized to 0-100
  const weightedScore =
    dueDateScore * WEIGHTS.DUE_DATE +
    (customerScore / 4) * 100 * WEIGHTS.CUSTOMER_TIER +
    (valueScore / 100) * 100 * WEIGHTS.TOTAL_VALUE +
    (shippingScore / 3) * 100 * WEIGHTS.SHIPPING_METHOD;

  return Math.min(100, Math.max(0, Math.round(weightedScore)));
}

function calculateDueDateScore(dueAt?: string): number {
  if (!dueAt) return 0;

  const due = new Date(dueAt);
  const now = new Date();
  const hoursUntilDue = (due.getTime() - now.getTime()) / (1000 * 60 * 60);

  // Exponential decay: urgent orders get much higher scores
  if (hoursUntilDue < 0) return 100; // Overdue
  if (hoursUntilDue < 2) return 90; // Due within 2 hours
  if (hoursUntilDue < 8) return 70; // Due within 8 hours (same day)
  if (hoursUntilDue < 24) return 50; // Due tomorrow
  if (hoursUntilDue < 48) return 30; // Due within 2 days
  return 10; // Not urgent
}

function calculateValueScore(totalValue?: number): number {
  if (!totalValue) return 0;

  // Logarithmic scale for value (diminishing returns)
  if (totalValue < 50) return 20;
  if (totalValue < 100) return 40;
  if (totalValue < 250) return 60;
  if (totalValue < 500) return 80;
  return 100;
}
