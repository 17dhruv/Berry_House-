import { FastifyInstance } from 'fastify';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2),
  tenantId: z.string().uuid().optional(), // For joining existing tenant
});

export async function authRoutes(fastify: FastifyInstance) {
  // POST /api/v1/auth/login
  fastify.post('/login', async (request, reply) => {
    const body = loginSchema.parse(request.body);

    // TODO: Implement actual authentication
    // For now, return a mock token
    const token = fastify.jwt.sign({
      id: 'user-123',
      email: body.email,
      tenantId: 'tenant-456',
      role: 'admin',
    });

    return {
      token,
      user: {
        id: 'user-123',
        email: body.email,
        name: 'Demo User',
        tenantId: 'tenant-456',
        role: 'admin',
      },
    };
  });

  // POST /api/v1/auth/register
  fastify.post('/register', async (request, reply) => {
    const body = registerSchema.parse(request.body);

    // TODO: Implement actual registration
    // - Hash password
    // - Create tenant (if no tenantId provided)
    // - Create user
    // - Return token

    const token = fastify.jwt.sign({
      id: 'new-user-123',
      email: body.email,
      tenantId: 'new-tenant-789',
      role: 'admin',
    });

    return reply.status(201).send({
      token,
      user: {
        id: 'new-user-123',
        email: body.email,
        name: body.name,
        tenantId: 'new-tenant-789',
        role: 'admin',
      },
    });
  });

  // POST /api/v1/auth/refresh
  fastify.post('/refresh', async (request, reply) => {
    await request.jwtVerify();

    // TODO: Implement token refresh logic
    const token = fastify.jwt.sign(request.user);

    return { token };
  });

  // POST /api/v1/auth/logout
  fastify.post('/logout', async (request, reply) => {
    // TODO: Implement token invalidation (redis blacklist)
    return { message: 'Logged out successfully' };
  });
}
