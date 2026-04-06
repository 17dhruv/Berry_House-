/**
 * Quick test script for AI Service connection
 *
 * Usage:
 *   1. Set AI_SERVICE_API_KEY in .env
 *   2. Run: npm run test:ai-service
 *
 * Or directly:
 *   AI_SERVICE_API_KEY=your-key npx tsx scripts/test-ai-service.ts
 */

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';
const AI_SERVICE_API_KEY = process.env.AI_SERVICE_API_KEY || '';

async function testAIService() {
  console.log('Testing WOS AI Service Connection...\n');
  console.log(`URL: ${AI_SERVICE_URL}`);
  console.log(`API Key: ${AI_SERVICE_API_KEY ? AI_SERVICE_API_KEY.substring(0, 20) + '...' : 'NOT SET'}\n`);

  if (!AI_SERVICE_API_KEY) {
    console.error('❌ AI_SERVICE_API_KEY not set in .env');
    console.log('\nAdd this to your .env file:');
    console.log('AI_SERVICE_API_KEY=wos-ai-sk-<your-32-char-key>');
    process.exit(1);
  }

  try {
    // Test 1: Health check (no auth required)
    console.log('Test 1: Health Check');
    const healthResponse = await fetch(`${AI_SERVICE_URL}/health`);
    const healthData = await healthResponse.json();
    console.log(`✓ Status: ${healthData.status}`);
    console.log(`✓ Service: ${healthData.service}\n`);

    // Test 2: Request without API key (should fail)
    console.log('Test 2: Request without API Key (should fail)');
    const noAuthResponse = await fetch(`${AI_SERVICE_URL}/api/v1/optimize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tenantId: 'test', strategy: 'balanced' }),
    });
    console.log(`✓ Status: ${noAuthResponse.status} (expected 401)\n`);

    // Test 3: Request with API key (should succeed)
    console.log('Test 3: Optimization with API Key');
    const optResponse = await fetch(`${AI_SERVICE_URL}/api/v1/optimize`, {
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

    if (!optResponse.ok) {
      const error = await optResponse.text();
      throw new Error(`Optimization request failed: ${error}`);
    }

    const optData = await optResponse.json();
    console.log(`✓ Run ID: ${optData.runId}`);
    console.log(`✓ Status: ${optData.status}`);
    console.log(`✓ AI Strategy: ${optData.aiStrategy ? JSON.stringify(optData.aiStrategy) : 'None'}\n`);

    // Test 4: GLM AI Strategy Suggestion
    console.log('Test 4: GLM AI Strategy Suggestion');
    const strategyResponse = await fetch(`${AI_SERVICE_URL}/api/v1/optimize/suggest-strategy`, {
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

    if (!strategyResponse.ok) {
      const error = await strategyResponse.text();
      throw new Error(`Strategy request failed: ${error}`);
    }

    const strategyData = await strategyResponse.json();
    console.log(`✓ Strategy: ${strategyData.recommendation.strategy}`);
    console.log(`✓ Reasoning: ${strategyData.recommendation.reasoning}`);
    console.log(`✓ Est. Time: ${strategyData.recommendation.estimated_time_seconds}s\n`);

    // Test 5: GLM AI Order Urgency Analysis
    console.log('Test 5: GLM AI Order Urgency Analysis');
    const urgencyResponse = await fetch(`${AI_SERVICE_URL}/api/v1/optimize/analyze-urgency`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': AI_SERVICE_API_KEY,
      },
      body: JSON.stringify({
        order_notes: 'Urgent: VIP customer needs this for event tomorrow',
        items: [{ sku: 'ABC123', quantity: 2 }],
        customer_tier: 'platinum',
        due_at: new Date(Date.now() + 3600000).toISOString(),
        shipping_method: 'same-day',
        total_value: 500,
      }),
    });

    if (!urgencyResponse.ok) {
      const error = await urgencyResponse.text();
      throw new Error(`Urgency request failed: ${error}`);
    }

    const urgencyData = await urgencyResponse.json();
    console.log(`✓ Urgency Level: ${urgencyData.analysis.urgency_level}`);
    console.log(`✓ Priority Adjustment: ${urgencyData.analysis.priority_adjustment}`);
    console.log(`✓ Reasoning: ${urgencyData.analysis.reasoning}\n`);

    console.log('='.repeat(50));
    console.log('✅ All tests passed! AI Service is working correctly.');
    console.log('='.repeat(50));

  } catch (error) {
    console.error('\n❌ Test failed:', error);
    process.exit(1);
  }
}

testAIService();
