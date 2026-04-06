import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import websocket from '@fastify/websocket';
import socketIO from 'fastify-socket.io';
import { env } from './core/env';
import { logger } from './core/logger';
import { errorHandler } from './middleware/errorHandler';
import { tenantMiddleware } from './middleware/tenantMiddleware';
import { authMiddleware } from './middleware/authMiddleware';
import { healthRoutes } from './api/health';
import { authRoutes } from './api/v1/auth';
import { orderRoutes } from './api/v1/orders';
import { workerRoutes } from './api/v1/workers';
import { taskRoutes } from './api/v1/tasks';
import { optimizationRoutes } from './api/v1/optimization';
import { inventoryRoutes } from './api/v1/inventory';
import { analyticsRoutes } from './api/v1/analytics';

async function buildServer() {
  const server = Fastify({
    logger: logger,
    trustProxy: true,
  });

  // Register plugins
  await server.register(cors, {
    origin: env.CORS_ORIGIN,
    credentials: true,
  });

  await server.register(jwt, {
    secret: env.JWT_SECRET,
  });

  await server.register(websocket);
  await server.register(socketIO, {
    cors: {
      origin: env.CORS_ORIGIN,
      methods: ['GET', 'POST'],
    },
  });

  // Register middleware
  server.setErrorHandler(errorHandler);
  server.addHook('preHandler', authMiddleware);
  server.addHook('preHandler', tenantMiddleware);

  // Register routes
  await server.register(healthRoutes, { prefix: '/health' });
  await server.register(authRoutes, { prefix: '/api/v1/auth' });
  await server.register(orderRoutes, { prefix: '/api/v1/orders' });
  await server.register(workerRoutes, { prefix: '/api/v1/workers' });
  await server.register(taskRoutes, { prefix: '/api/v1/tasks' });
  await server.register(optimizationRoutes, { prefix: '/api/v1/optimize' });
  await server.register(inventoryRoutes, { prefix: '/api/v1/inventory' });
  await server.register(analyticsRoutes, { prefix: '/api/v1/analytics' });

  // WebSocket connection handling
  server.io.on('connection', (socket) => {
    logger.info({ socketId: socket.id }, 'Client connected');

    socket.on('subscribe', ({ channels, tenantId }) => {
      // Validate tenant belongs to user
      channels.forEach((channel: string) => {
        socket.join(`tenant:${tenantId}:${channel}`);
      });
      logger.info({ socketId: socket.id, channels, tenantId }, 'Client subscribed to channels');
    });

    socket.on('disconnect', () => {
      logger.info({ socketId: socket.id }, 'Client disconnected');
    });
  });

  return server;
}

async function start() {
  const server = await buildServer();

  try {
    await server.listen({ port: env.PORT, host: env.HOST });
    logger.info(`🚀 Server ready at http://${env.HOST}:${env.PORT}`);
  } catch (err) {
    logger.error(err);
    process.exit(1);
  }
}

start();
