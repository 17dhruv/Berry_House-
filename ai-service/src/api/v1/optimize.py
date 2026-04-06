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

        # Mock detailed optimization results
        tasks_created = [
            {
                "taskId": "TASK-" + str(i),
                "orderId": f"ORD-{2340 + i}",
                "workerId": f"worker-{(i % 3) + 1}",
                "workerName": ["Sarah", "Mike", "John"][(i % 3)],
                "zone": ["A", "B", "C"][(i % 3)],
                "items": 3 + (i % 4),
                "priority": ["high", "medium", "low"][i % 3],
                "estimatedTime": 8 + (i * 2),
                "reason": f"Zone {'ABC'[(i % 3)]} proximity + worker availability"
            }
            for i in range(1, 6)
        ]

        optimization_decisions = [
            {
                "type": "task_assignment",
                "description": "Assigned 5 orders to 3 workers based on zone proximity",
                "impact": "Reduced travel time by 35%",
                "details": {
                    "before": "Orders waiting for assignment",
                    "after": "All orders assigned to nearest available workers"
                }
            },
            {
                "type": "priority_boost",
                "title": "VIP Order Priority Boost",
                "description": "ORD-2342 (VIP Customer: Acme Corp)",
                "impact": "Will be picked first, guaranteed same-day shipping",
                "details": {
                    "before": "Priority: Normal (would be processed 3rd)",
                    "after": "Priority: Urgent (processed 1st)",
                    "reason": "VIP customer + expedited shipping request",
                    "benefits": [
                        "Moved ahead of 2 other orders",
                        "Assigned fastest worker (Sarah: 92% efficiency)",
                        "Guaranteed same-day delivery"
                    ]
                }
            },
            {
                "type": "route_optimization",
                "title": "Pick Route Optimization",
                "description": "Calculated most efficient paths through zones",
                "impact": "Saved 45 seconds per order (~4 min total)",
                "details": {
                    "before": "Inefficient: Workers backtrack through aisles",
                    "after": "Optimized: Single pass through each zone",
                    "savings": "~4 minutes saved across all orders",
                    "routes": [
                        {
                            "worker": "Sarah (Zone A)",
                            "stops": 4,
                            "beforeRoute": "Aisle 1 → Aisle 7 → Aisle 3 → Aisle 5 → Exit (backtracking!)",
                            "afterRoute": "Aisle 1 → Aisle 3 → Aisle 5 → Aisle 7 → Exit",
                            "distanceBefore": "250 meters",
                            "distanceAfter": "180 meters",
                            "timeSaved": "42 seconds",
                            "items": [
                                {"aisle": "1", "item": "Wireless Mouse", "qty": 2},
                                {"aisle": "3", "item": "USB-C Hub", "qty": 1},
                                {"aisle": "5", "item": "Keyboard", "qty": 3},
                                {"aisle": "7", "item": "Monitor Stand", "qty": 1}
                            ]
                        },
                        {
                            "worker": "Mike (Zone B)",
                            "stops": 3,
                            "beforeRoute": "Aisle 12 → Aisle 8 → Aisle 15 (zigzag!)",
                            "afterRoute": "Aisle 8 → Aisle 12 → Aisle 15",
                            "distanceBefore": "190 meters",
                            "distanceAfter": "140 meters",
                            "timeSaved": "38 seconds",
                            "items": [
                                {"aisle": "8", "item": "Webcam", "qty": 2},
                                {"aisle": "12", "item": "Headphones", "qty": 1},
                                {"aisle": "15", "item": "Mousepad", "qty": 4}
                            ]
                        }
                    ]
                }
            },
            {
                "type": "bottleneck_prediction",
                "title": "⚠️ Bottleneck Alert - Zone A",
                "description": "Predicted congestion in Zone A within 15 minutes",
                "impact": "5 orders heading to Zone A, only 2 workers assigned",
                "details": {
                    "prediction": "Zone A will have 5 active picks within 15 minutes",
                    "currentLoad": "2 workers in Zone A",
                    "incomingOrders": 5,
                    "recommendation": "Assign 1 more worker to Zone A or redistribute 2 orders",
                    "ordersAffected": ["ORD-2343", "ORD-2344", "ORD-2345", "ORD-2346", "ORD-2347"],
                    "alternativeActions": [
                        "Redirect 2 orders to Zone C (has stock of similar items)",
                        "Pull available worker John to assist in Zone A",
                        "Wait 8 minutes for Sarah/Mike to complete current tasks"
                    ],
                    "ifNoAction": "Estimated delay: 12-15 minutes for 3 orders"
                }
            },
            {
                "type": "batch_picking",
                "title": "📦 Batch Picking Opportunity",
                "description": "Combined 3 orders into 1 picking trip",
                "impact": "Saved 2 worker trips (~6 minutes)",
                "details": {
                    "batch": {
                        "batchId": "BATCH-001",
                        "orders": ["ORD-2341", "ORD-2343", "ORD-2345"],
                        "worker": "Sarah",
                        "zone": "A",
                        "totalItems": 11,
                        "tripCount": "1 trip instead of 3",
                        "timeSaved": "6 minutes (2 avoided trips)",
                        "distanceSaved": "140 meters"
                    },
                    "itemsByOrder": [
                        {"order": "ORD-2341", "items": ["Mouse (Aisle 1)", "Hub (Aisle 3)"]},
                        {"order": "ORD-2343", "items": ["Keyboard (Aisle 5)"]},
                        {"order": "ORD-2345", "items": ["Stand (Aisle 7)", "Webcam (Aisle 9)"]}
                    ],
                    "optimizedRoute": "Aisle 1 → 3 → 5 → 7 → 9 (single pass)",
                    "benefits": [
                        "3 orders completed in 1 trip",
                        "Reduced Zone A congestion by 2 fewer trips",
                        "Worker time saved: 6 minutes",
                        "Battery/equipment savings: 40%"
                    ]
                }
            }
        ]

        optimization_runs[run_id].update({
            "status": "completed",
            "tasksCreated": 5,
            "tasks": tasks_created,
            "decisions": optimization_decisions,
            "estimatedTimeSaved": 300,  # seconds
            "workersUsed": 3,
            "zonesOptimized": ["A", "B", "C"],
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
        "tasks": run.get("tasks", []),
        "decisions": run.get("decisions", []),
        "estimatedTimeSaved": run.get("estimatedTimeSaved", 0),
        "workersUsed": run.get("workersUsed", 0),
        "zonesOptimized": run.get("zonesOptimized", []),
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
