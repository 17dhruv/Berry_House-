import { FastifyError, FastifyRequest, FastifyReply } from 'fastify';
import { logger } from '../core/logger';

export async function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply
) {
  const { validation, statusCode } = error;

  logger.error({
    error: {
      message: error.message,
      code: error.code,
      statusCode,
      validation,
    },
    request: {
      method: request.method,
      url: request.url,
      body: request.body,
      params: request.params,
      query: request.query,
    },
  }, 'Request failed');

  // Handle validation errors
  if (validation) {
    return reply.status(400).send({
      error: 'Validation Error',
      details: validation,
    });
  }

  // Handle JWT errors
  if (error.code === 'FST_JWT_NO_AUTHORIZATION_HEADER') {
    return reply.status(401).send({
      error: 'Unauthorized',
      message: 'Missing authorization header',
    });
  }

  if (error.code === 'FST_JWT_AUTHORIZATION_TOKEN_EXPIRED') {
    return reply.status(401).send({
      error: 'Unauthorized',
      message: 'Token expired',
    });
  }

  // Default error response
  const status = statusCode || 500;
  return reply.status(status).send({
    error: error.name || 'Internal Server Error',
    message: error.message || 'An unexpected error occurred',
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
  });
}
