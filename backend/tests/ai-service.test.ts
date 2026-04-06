/**
 * Test script for Node.js backend → Python AI Service connection
 *
 * This tests:
 * 1. API key authentication
 * 2. Optimization endpoint
 * 3. GLM AI integration
 */

import { describe, it, expect, beforeAll } from 'vitest';

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';
const AI_SERVICE_API_KEY = process.env.AI_SERVICE_API_KEY || '';

describe('AI Service Integration Tests', () => {
  beforeAll(() => {
    if (!AI_SERVICE_API_KEY) {
      console.warn('⚠️  AI_SERVICE_API_KEY not set, skipping auth tests');
    }
  });

  it('should return health check without API key', async () => {
    const response = await fetch(`${AI_SERVICE_URL}/health`);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.status).toBe('ok');
    expect(data.service).toBe('wos-ai-service');
  });

  it('should fail optimization without API key', async () => {
    const response = await fetch(`${AI_SERVICE_URL}/api/v1/optimize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tenantId: 'test-tenant-123',
        strategy: 'balanced',
      }),
    });

    expect(response.status).toBe(401);
  });

  if (AI_SERVICE_API_KEY) {
    it('should run optimization with valid API key', async () => {
      const response = await fetch(`${AI_SERVICE_URL}/api/v1/optimize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': AI_SERVICE_API_KEY,
        },
        body: JSON.stringify({
          tenantId: 'test-tenant-123',
          strategy: 'balanced',
          useAI: true,
        }),
      });

      const data = await response.json();
      expect(response.status).toBe(202);
      expect(data.runId).toBeDefined();
      expect(data.status).toBe('processing');

      // Wait a bit and check status
      await new Promise((resolve) => setTimeout(resolve, 3000));

      const statusResponse = await fetch(
        `${AI_SERVICE_URL}/api/v1/optimize/${data.runId}/status`,
        {
          headers: {
            'X-API-Key': AI_SERVICE_API_KEY,
          },
        }
      );

      const statusData = await statusResponse.json();
      console.log('Optimization status:', statusData);
      expect(statusData.runId).toBe(data.runId);
    });

    it('should suggest strategy using GLM AI', async () => {
      const response = await fetch(`${AI_SERVICE_URL}/api/v1/optimize/suggest-strategy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': AI_SERVICE_API_KEY,
        },
        body: JSON.stringify({
          pending_orders: 50,
          available_workers: 8,
          active_tasks: 12,
          avg_complexity: 'medium',
          time_of_day: 'morning',
          urgent_orders: 5,
        }),
      });

      const data = await response.json();
      console.log('AI Strategy recommendation:', data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.recommendation).toBeDefined();
      expect(data.recommendation.strategy).toMatch(/greedy|balanced|thorough/);
    });

    it('should analyze order urgency using GLM AI', async () => {
      const response = await fetch(`${AI_SERVICE_URL}/api/v1/optimize/analyze-urgency`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': AI_SERVICE_API_KEY,
        },
        body: JSON.stringify({
          order_notes: 'Urgent: VIP customer needs this for event tomorrow',
          items: [{ sku: 'ABC123', quantity: 2 }],
          customer_tier: 'platinum',
          due_at: new Date(Date.now() + 3600000).toISOString(), // 1 hour from now
          shipping_method: 'same-day',
          total_value: 500,
        }),
      });

      const data = await response.json();
      console.log('Order urgency analysis:', data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.analysis).toBeDefined();
      expect(data.analysis.urgency_level).toMatch(/low|medium|high|critical/);
    });

    it('should explain task assignment using GLM AI', async () => {
      const response = await fetch(`${AI_SERVICE_URL}/api/v1/optimize/explain-assignment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': AI_SERVICE_API_KEY,
        },
        body: JSON.stringify({
          task: {
            orderId: 'ORD-123',
            items: [{ sku: 'ABC123', quantity: 2 }],
            estimatedDuration: 300,
            zone: 'A',
          },
          worker: {
            name: 'John',
            currentZone: 'A',
            efficiencyScore: 1.2,
            skills: ['forklift'],
          },
          order: {
            customerTier: 'platinum',
            dueAt: new Date(Date.now() + 7200000).toISOString(),
          },
        }),
      });

      const data = await response.json();
      console.log('Assignment explanation:', data);

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.explanation).toBeDefined();
      expect(typeof data.explanation).toBe('string');
    });
  }
});
