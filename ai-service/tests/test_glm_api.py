"""
Test script for GLM API connection.

Run this to verify the GLM API is working correctly.
"""
import asyncio
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from src.core.glm_client import GLMClient
from src.core.config import settings


async def test_glm_connection():
    """Test basic GLM API connection."""
    print("Testing GLM API Connection...")
    print(f"API Key: {settings.GLM_API_KEY[:20]}...")
    print(f"Base URL: {settings.GLM_BASE_URL}")
    print(f"Model: {settings.GLM_MODEL}")
    print()

    client = GLMClient(
        api_key=settings.GLM_API_KEY,
        base_url=settings.GLM_BASE_URL,
        model=settings.GLM_MODEL,
    )

    try:
        # Test 1: Simple chat completion
        print("Test 1: Simple chat completion")
        response = await client._make_request(
            messages=[{"role": "user", "content": "Say 'GLM API is working!' in JSON format: {\"status\": \"...\"}"}],
            max_tokens=100,
        )
        print(f"Response: {response}")
        print("✓ Test 1 passed\n")

        # Test 2: Suggest optimization strategy
        print("Test 2: Suggest optimization strategy")
        warehouse_state = {
            "pending_orders": 50,
            "available_workers": 8,
            "active_tasks": 12,
            "avg_complexity": "medium",
            "time_of_day": "morning",
            "urgent_orders": 5,
        }
        strategy = await client.suggest_optimization_strategy(warehouse_state)
        print(f"Strategy recommendation: {strategy}")
        print("✓ Test 2 passed\n")

        # Test 3: Analyze order urgency
        print("Test 3: Analyze order urgency")
        order_data = {
            "items": [{"sku": "ABC123", "quantity": 2}],
            "customerTier": "gold",
            "dueAt": "2026-04-06T14:00:00Z",
            "shippingMethod": "express",
            "totalValue": 250.00,
        }
        urgency = await client.analyze_order_urgency("Urgent: Customer needs this for event tomorrow", order_data)
        print(f"Urgency analysis: {urgency}")
        print("✓ Test 3 passed\n")

        # Test 4: Explain task assignment
        print("Test 4: Explain task assignment")
        task = {"orderId": "ORD-123", "items": [{"sku": "ABC", "quantity": 1}], "estimatedDuration": 300, "zone": "A"}
        worker = {"name": "John", "currentZone": "A", "efficiencyScore": 1.2, "skills": ["forklift"]}
        order = {"customerTier": "platinum", "dueAt": "2026-04-06T15:00:00Z"}
        explanation = await client.explain_task_assignment(task, worker, order)
        print(f"Explanation: {explanation}")
        print("✓ Test 4 passed\n")

        print("=" * 50)
        print("All tests passed! GLM API is working correctly.")
        print("=" * 50)

    except Exception as e:
        print(f"\n✗ Test failed: {e}")
        import traceback
        traceback.print_exc()
        return False
    finally:
        await client.close()

    return True


if __name__ == "__main__":
    # Check if API key is configured
    if not settings.GLM_API_KEY:
        print("Error: GLM_API_KEY not configured in .env file")
        print("Add this line to ai-service/.env:")
        print('GLM_API_KEY=1d4044cf1949416ba434807624f6ceb3.9WgSnJeCbG9BNaJ8')
        sys.exit(1)

    success = asyncio.run(test_glm_connection())
    sys.exit(0 if success else 1)
