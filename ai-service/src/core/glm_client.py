import httpx
import json
from typing import Optional, Dict, Any, List
from src.core.config import settings


class GLMClient:
    """Client for GLM API (Z.AI) for AI-powered optimization decisions."""

    def __init__(
        self,
        api_key: str,
        base_url: str = "https://api.z.ai/api/coding/paas/v4",
        model: str = "glm-4.7",
    ):
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.client = httpx.AsyncClient(timeout=30.0)

    async def close(self):
        await self.client.aclose()

    async def _make_request(
        self,
        messages: List[Dict[str, str]],
        max_tokens: int = 4096,
        temperature: float = 0.7,
    ) -> str:
        """Make a request to the GLM API."""

        payload = {
            "model": self.model,
            "messages": messages,
            "max_tokens": max_tokens,
            "temperature": temperature,
        }

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

        response = await self.client.post(
            f"{self.base_url}/chat/completions",
            headers=headers,
            json=payload,
        )

        response.raise_for_status()
        data = response.json()

        # GLM API returns content in "reasoning_content" or "content" field
        message = data["choices"][0]["message"]
        return message.get("content") or message.get("reasoning_content", "")

    async def analyze_order_urgency(
        self,
        order_notes: Optional[str],
        order_data: Dict[str, Any],
    ) -> Dict[str, Any]:
        """
        Use GLM to analyze order urgency and recommend priority adjustments.

        Returns a dict with:
        - urgency_level: "low", "medium", "high", "critical"
        - priority_adjustment: suggested priority score adjustment (-20 to +20)
        - reasoning: explanation for the recommendation
        """

        prompt = f"""You are a warehouse order analyzer. Assess this order's urgency and respond ONLY with JSON (no other text):

Order: Tier={order_data.get('customerTier', 'unknown')}, Due={order_data.get('dueAt', 'not specified')}, Value=${order_data.get('totalValue', 0):.2f}, Notes="{order_notes or 'None'}"

Your response must be ONLY this JSON format (no markdown):
{{"urgency_level": "low|medium|high|critical", "priority_adjustment": integer between -20 and +20, "reasoning": "brief explanation"}}"""

        try:
            response = await self._make_request(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,  # Lower temperature for more consistent analysis
                max_tokens=500,
            )

            # Parse JSON from response - try multiple methods
            import re

            # Method 1: Direct JSON parse
            try:
                return json.loads(response.strip())
            except:
                pass

            # Method 2: Find JSON object with proper boundaries
            json_match = re.search(r'\{[^{}]*"(?:urgency_level|priority_adjustment)"[^{}]*\}', response)
            if json_match:
                return json.loads(json_match.group())

            # Method 3: Last attempt - find any JSON-like object
            json_match = re.search(r'\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}', response)
            if json_match:
                try:
                    return json.loads(json_match.group())
                except:
                    pass

        except Exception as e:
            print(f"GLM API error in analyze_order_urgency: {e}")

        # Fallback response
        return {
            "urgency_level": "medium",
            "priority_adjustment": 0,
            "reasoning": "Unable to analyze with AI, using default priority",
        }

    async def suggest_optimization_strategy(
        self,
        warehouse_state: Dict[str, Any],
    ) -> Dict[str, Any]:
        """
        Use GLM to recommend the best optimization strategy based on current state.

        Returns:
        - strategy: "greedy" | "balanced" | "thorough"
        - reasoning: explanation
        """

        prompt = f"""You are a warehouse optimization AI. Analyze this state and respond ONLY with a JSON object (no other text):

State: Pending Orders={warehouse_state.get('pending_orders', 0)}, Workers={warehouse_state.get('available_workers', 0)}, Urgent={warehouse_state.get('urgent_orders', 0)}

Strategies: "greedy" (fast), "balanced" (default), "thorough" (optimal but slow)

Your response must be ONLY this JSON format (no markdown, no explanation):
{{"strategy": "greedy|balanced|thorough", "reasoning": "brief reason", "estimated_time_seconds": number}}"""

        try:
            response = await self._make_request(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.5,
                max_tokens=500,
            )

            # Parse JSON from response - try multiple methods
            import re

            # Method 1: Direct JSON parse
            try:
                result = json.loads(response.strip())
                if "strategy" in result:
                    return result
            except Exception as e:
                print(f"Direct JSON parse failed: {e}")

            # Method 2: Find JSON object with strategy key
            json_match = re.search(r'\{[^{}]*"strategy"[^{}]*\}', response)
            if json_match:
                try:
                    return json.loads(json_match.group())
                except Exception as e:
                    print(f"Strategy JSON parse failed: {e}")

            # Method 3: Last attempt - find any JSON-like object
            json_match = re.search(r'\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}', response)
            if json_match:
                try:
                    return json.loads(json_match.group())
                except Exception as e:
                    print(f"Generic JSON parse failed: {e}")

            print(f"Could not parse JSON from response: {response[:200]}...")

        except Exception as e:
            print(f"GLM API error in suggest_optimization_strategy: {e}")
            import traceback
            traceback.print_exc()

        # Fallback response
        return {
            "strategy": "balanced",
            "reasoning": "Using balanced strategy (AI unavailable)",
            "estimated_time_seconds": 5,
        }

    async def explain_task_assignment(
        self,
        task: Dict[str, Any],
        worker: Dict[str, Any],
        order: Dict[str, Any],
    ) -> str:
        """
        Generate a natural language explanation for why a task was assigned to a worker.
        Useful for dashboard display and worker notifications.
        """

        prompt = f"""Explain why this warehouse task was assigned to this worker.

Task:
- Order ID: {task.get('orderId')}
- Items: {len(task.get('items', []))} items
- Estimated Duration: {task.get('estimatedDuration', 0)} seconds
- Zone: {task.get('zone', 'unknown')}

Worker:
- Name: {worker.get('name')}
- Current Zone: {worker.get('currentZone', 'unknown')}
- Efficiency Score: {worker.get('efficiencyScore', 1.0)}
- Skills: {worker.get('skills', [])}

Order:
- Customer Tier: {order.get('customerTier', 'unknown')}
- Due: {order.get('dueAt', 'not specified')}

Provide a brief, friendly explanation (1-2 sentences) for the worker dashboard."""

        try:
            response = await self._make_request(
                messages=[{"role": "user", "content": prompt}],
                temperature=0.7,
                max_tokens=200,
            )
            return response.strip()

        except Exception as e:
            print(f"GLM API error in explain_task_assignment: {e}")
            return f"Assigned based on availability and zone proximity."


# Global GLM client instance
_glm_client: Optional[GLMClient] = None


def get_glm_client() -> GLMClient:
    """Get or create the global GLM client instance."""
    global _glm_client
    if _glm_client is None:
        if not settings.GLM_API_KEY:
            raise ValueError("GLM_API_KEY not configured")
        _glm_client = GLMClient(
            api_key=settings.GLM_API_KEY,
            base_url=settings.GLM_BASE_URL,
            model=settings.GLM_MODEL,
        )
    return _glm_client
