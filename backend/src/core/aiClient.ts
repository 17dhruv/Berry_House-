import axios, { AxiosInstance } from 'axios';
import { env } from './env.js';
import { logger } from './logger.js';

class AIClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: env.AI_SERVICE_URL,
      timeout: env.AI_SERVICE_TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': env.AI_SERVICE_API_KEY,
      },
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        logger.error({ error: error.message }, 'AI service request failed');
        throw error;
      }
    );
  }

  async runOptimization(params: {
    tenantId: string;
    strategy: 'greedy' | 'balanced' | 'thorough';
    maxTasks?: number;
    workerIds?: string[];
  }) {
    const response = await this.client.post('/api/v1/optimize', params);
    return response.data;
  }

  async getOptimizationStatus(runId: string) {
    const response = await this.client.get(`/api/v1/optimize/${runId}/status`);
    return response.data;
  }

  async calculatePriorityScore(order: {
    items: Array<{ sku: string; quantity: number }>;
    dueAt?: string;
    customerTier: string;
    shippingMethod?: string;
    totalValue?: number;
  }) {
    const response = await this.client.post('/api/v1/priority/calculate', { order });
    return response.data;
  }
}

export const aiClient = new AIClient();
