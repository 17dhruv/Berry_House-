from fastapi import APIRouter, BackgroundTasks, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
import uuid
from src.core.glm_client import get_glm_client
from src.core.config import settings

router = APIRouter()


class OptimizeRequest(BaseModel):
    tenantId: str = Field(..., description="Tenant ID for multi-tenancy")
    strategy: str = Field(default="balanced", description="Optimization strategy: greedy, balanced, or thorough")
    maxTasks: Optional[int] = Field(None, description="Maximum number of tasks to create")
    workerIds: Optional[List[str]] = Field(None, description="Specific worker IDs to assign (optional)")
    useAI: bool = Field(default=True, description="Use GLM AI for strategy optimization")


class TaskItem(BaseModel):
    orderId: str
    workerId: Optional[str] = None
    items: List[dict]
    estimatedDuration: int
    routeCoordinates: List[tuple]


class OptimizeResponse(BaseModel):
    runId: str
    status: str
    message: str
    tasksCreated: int
    estimatedTimeSaved: int
    aiStrategy: Optional[dict] = None


class WarehouseState(BaseModel):
    """Current warehouse state for AI strategy recommendation."""
    pending_orders: int
    available_workers: int
    active_tasks: int
    avg_complexity: str = "medium"
    time_of_day: str = "morning"
    urgent_orders: int = 0


# In-memory storage for demo (TODO: Replace with Redis)
optimization_runs = {}


@router.post("", response_model=OptimizeResponse)
async def run_optimization(request: OptimizeRequest, background_tasks: BackgroundTasks):
    """
    Run warehouse optimization algorithm.

    This endpoint:
    1. Optionally uses GLM AI to recommend optimization strategy
    2. Fetches pending orders, available workers, and inventory
    3. Runs task assignment algorithm
    4. Runs route optimization algorithm
    5. Returns optimization results
    """
    run_id = str(uuid.uuid4())
    ai_strategy = None

    # Use GLM AI to suggest strategy if enabled
    if request.useAI and settings.GLM_API_KEY:
        try:
            # Simulate warehouse state (TODO: fetch real data)
            warehouse_state = {
                "pending_orders": 50,
                "available_workers": 8,
                "active_tasks": 12,
                "avg_complexity": "medium",
                "time_of_day": "morning",
                "urgent_orders": 5,
            }
            ai_strategy = await get_glm_client().suggest_optimization_strategy(warehouse_state)

            # Use AI-suggested strategy
            if ai_strategy.get("strategy"):
                request.strategy = ai_strategy["strategy"]

        except Exception as e:
            print(f"AI strategy suggestion failed: {e}")

    # Store initial state
    optimization_runs[run_id] = {
        "runId": run_id,
        "tenantId": request.tenantId,
        "status": "processing",
        "strategy": request.strategy,
        "aiStrategy": ai_strategy,
        "startedAt": datetime.utcnow().isoformat(),
    }

    # Run optimization in background
    background_tasks.add_task(
        _execute_optimization,
        run_id,
        request.tenantId,
        request.strategy,
        request.maxTasks,
        request.workerIds,
    )

    return OptimizeResponse(
        runId=run_id,
        status="processing",
        message="Optimization started successfully",
        tasksCreated=0,
        estimatedTimeSaved=0,
        aiStrategy=ai_strategy,
    )


async def _execute_optimization(
    run_id: str,
    tenant_id: str,
    strategy: str,
    max_tasks: Optional[int],
    worker_ids: Optional[List[str]],
):
    """Execute the optimization algorithm in the background."""
    try:
        # TODO: Implement actual optimization logic
        # 1. Fetch data from database
        # 2. Run priority scoring
        # 3. Run task assignment algorithm
        # 4. Run route optimization
        # 5. Save tasks to database

        # Simulate processing time
        import asyncio
        await asyncio.sleep(2)

        optimization_runs[run_id].update({
            "status": "completed",
            "tasksCreated": 5,
            "estimatedTimeSaved": 300,  # seconds
            "completedAt": datetime.utcnow().isoformat(),
        })

    except Exception as e:
        optimization_runs[run_id].update({
            "status": "failed",
            "error": str(e),
            "completedAt": datetime.utcnow().isoformat(),
        })


@router.get("/{run_id}/status")
async def get_optimization_status(run_id: str):
    """Get the status of an optimization run."""
    if run_id not in optimization_runs:
        raise HTTPException(status_code=404, detail="Optimization run not found")

    run = optimization_runs[run_id]
    return {
        "runId": run_id,
        "status": run.get("status"),
        "tasksCreated": run.get("tasksCreated", 0),
        "estimatedTimeSaved": run.get("estimatedTimeSaved", 0),
        "startedAt": run.get("startedAt"),
        "completedAt": run.get("completedAt"),
    }


@router.post("/suggest-strategy")
async def suggest_strategy(state: WarehouseState):
    """
    Use GLM AI to suggest the best optimization strategy based on warehouse state.

    This endpoint tests the GLM API connection and returns AI-powered strategy recommendations.
    """
    if not settings.GLM_API_KEY:
        raise HTTPException(
            status_code=501,
            detail="GLM API not configured. Set GLM_API_KEY in environment."
        )

    try:
        glm_client = get_glm_client()
        recommendation = await glm_client.suggest_optimization_strategy(state.dict())

        return {
            "success": True,
            "warehouse_state": state.dict(),
            "recommendation": recommendation,
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"GLM API request failed: {str(e)}"
        )


@router.post("/analyze-urgency")
async def analyze_urgency(
    order_notes: Optional[str] = None,
    items: List[dict] = [],
    customer_tier: str = "bronze",
    due_at: Optional[str] = None,
    shipping_method: str = "standard",
    total_value: float = 0,
):
    """
    Use GLM AI to analyze order urgency and recommend priority adjustments.

    This endpoint tests the GLM API connection for order analysis.
    """
    if not settings.GLM_API_KEY:
        raise HTTPException(
            status_code=501,
            detail="GLM API not configured. Set GLM_API_KEY in environment."
        )

    try:
        glm_client = get_glm_client()
        order_data = {
            "items": items,
            "customerTier": customer_tier,
            "dueAt": due_at,
            "shippingMethod": shipping_method,
            "totalValue": total_value,
        }

        analysis = await glm_client.analyze_order_urgency(order_notes, order_data)

        return {
            "success": True,
            "order_data": order_data,
            "analysis": analysis,
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"GLM API request failed: {str(e)}"
        )


@router.post("/explain-assignment")
async def explain_assignment(
    task: dict,
    worker: dict,
    order: dict,
):
    """
    Use GLM AI to generate a natural language explanation for task assignment.

    Useful for dashboard display and worker notifications.
    """
    if not settings.GLM_API_KEY:
        raise HTTPException(
            status_code=501,
            detail="GLM API not configured. Set GLM_API_KEY in environment."
        )

    try:
        glm_client = get_glm_client()
        explanation = await glm_client.explain_task_assignment(task, worker, order)

        return {
            "success": True,
            "explanation": explanation,
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"GLM API request failed: {str(e)}"
        )
