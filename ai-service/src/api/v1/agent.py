"""
AI Agent API Endpoints

Provides a conversational interface to the warehouse optimization algorithms.
Uses pattern matching for natural language queries.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any, Literal
from datetime import datetime
import re
from src.core.config import settings

router = APIRouter()


class ChatRequest(BaseModel):
    message: str = Field(..., description="User's message to the AI agent")
    userId: str = Field(..., description="User ID for context")
    userRole: Literal["manager", "worker"] = Field(..., description="User role")
    conversationId: Optional[str] = Field(None, description="Conversation session ID")


class ChatResponse(BaseModel):
    response: str
    intent: str
    data: Optional[Dict[str, Any]] = None
    suggestions: List[str] = []


class AgentStatusResponse(BaseModel):
    status: Literal["idle", "processing", "error"]
    lastOptimizationRun: Optional[str] = None
    tasksCreatedToday: int = 0
    uptimeSeconds: float = 0


class ActivityLogItem(BaseModel):
    timestamp: str
    type: Literal["assignment", "optimization", "priority_change", "route_calculation"]
    description: str
    details: Dict[str, Any]


class ActivityLogResponse(BaseModel):
    activities: List[ActivityLogItem]
    total: int


# Pattern matching intents
INTENTS = {
    "status": [
        r"how many.*order",
        r"how many.*pending",
        r"how many.*waiting",
        r"what.*status",
        r"urgent.*order",
        r"pending.*task",
        r"current.*state",
    ],
    "inventory": [
        r"stock.*status",
        r"check.*inventory",
        r"how many.*item",
        r"stock.*level",
        r"inventory.*check",
        r"what.*in.*stock",
        r"available.*stock",
    ],
    "low_stock": [
        r"low.*stock",
        r"running.*low",
        r"running.*out",
        r"stock.*out",
        r"need.*reorder",
        r"reorder.*point",
        r"almost.*empty",
        r"few.*left",
    ],
    "stock_alert": [
        r"alert.*stock",
        r"notify.*low",
        r"when.*run.*out",
        r"will.*expire",
        r"expiring.*soon",
        r"out.*of.*stock",
    ],
    "optimize": [
        r"optimize",
        r"run.*optimization",
        r"assign.*task",
        r"rebalance",
        r"start.*optimization",
    ],
    "explain": [
        r"why.*assign",
        r"how.*decide",
        r"explain.*decision",
        r"why.*this",
        r"how.*work",
    ],
    "predict": [
        r"predict",
        r"forecast",
        r"estimate.*time",
        r"how long.*take",
        r"tomorrow.*workload",
    ],
    "help": [
        r"help",
        r"stuck",
        r"issue",
        r"problem",
        r"error",
        r"support",
    ],
    "my_tasks": [
        r"my.*task",
        r"what.*next",
        r"what.*should.*do",
        r"my.*assignment",
    ],
}


def detect_intent(message: str) -> Optional[str]:
    """Detect user intent from message using pattern matching."""
    message_lower = message.lower().strip()

    for intent, patterns in INTENTS.items():
        for pattern in patterns:
            if re.search(pattern, message_lower):
                return intent

    return "general"


def generate_response(
    intent: str,
    message: str,
    user_role: str,
    user_id: str,
) -> tuple[str, List[str], Optional[Dict[str, Any]]]:
    """
    Generate AI response based on intent.

    Returns: (response_text, suggestions, data)
    """

    # Mock data - in production, fetch from database
    if intent == "status":
        response = "📊 Current warehouse status:\n• 47 orders pending\n• 3 urgent orders (due within 2 hours)\n• 8 workers active\n• 5 tasks in progress"
        suggestions = ["Show urgent orders", "Optimize now", "Worker status"]
        data = {
            "pendingOrders": 47,
            "urgentOrders": 3,
            "activeWorkers": 8,
            "tasksInProgress": 5,
        }

    elif intent == "inventory":
        low_stock = get_low_stock_items()
        out_of_stock = get_out_of_stock_items()

        response = f"📦 Inventory Status:\n• Total SKUs: {len(inventory_data)}\n• Low stock items: {len(low_stock)}\n• Out of stock: {len(out_of_stock)}\n\n"
        if low_stock:
            response += "⚠️ Low Stock:\n"
            for item in low_stock[:3]:
                response += f"  • {item['sku']} ({item['name']}): {item['currentStock']} units\n"

        suggestions = ["Show low stock", "Check reorder points", "Stock alerts"]
        data = {
            "totalSKUs": len(inventory_data),
            "lowStockCount": len(low_stock),
            "outOfStockCount": len(out_of_stock),
            "lowStockItems": low_stock[:5],
        }

    elif intent == "low_stock":
        low_stock = get_low_stock_items()
        critical = [item for item in low_stock if item["status"] == "critical"]
        out_of_stock = get_out_of_stock_items()

        response = f"⚠️ Stock Alert - {len(low_stock)} items need attention!\n\n"

        if out_of_stock:
            response += f"🔴 OUT OF STOCK ({len(out_of_stock)}):\n"
            for item in out_of_stock:
                response += f"  • {item['sku']} ({item['name']}) - Location: {item['location']}\n"

        if critical:
            response += f"\n🟠 CRITICAL LEVEL ({len(critical)}):\n"
            for item in critical:
                days_left = calculate_days_until_out_of_stock(item)
                response += f"  • {item['sku']} ({item['name']})\n    Stock: {item['currentStock']}/{item['reorderPoint']} - Runs out in {days_left} days\n"

        response += f"\n💡 Recommended: Reorder {len(low_stock)} items now"
        suggestions = ["Create reorder list", "Alert suppliers", "View full inventory"]
        data = {
            "lowStockItems": low_stock,
            "criticalItems": critical,
            "outOfStockItems": out_of_stock,
            "needsReorder": len(low_stock),
        }

    elif intent == "stock_alert":
        # Extract SKU from message if mentioned
        sku_match = re.search(r'SKU[-\s]?(\d+|[A-Z]-\d+)', message, re.IGNORECASE)

        if sku_match:
            sku = f"SKU-{sku_match.group(1)}"
            item = get_stock_status(sku)

            if item:
                days_left = calculate_days_until_out_of_stock(item)
                status_emoji = "🔴" if item["status"] == "critical" else "🟠" if item["status"] == "low_stock" else "🟢"

                response = f"{status_emoji} Stock Status for {item['name']} ({sku}):\n\n"
                response += f"• Current Stock: {item['currentStock']} units\n"
                response += f"• Reorder Point: {item['reorderPoint']} units\n"
                response += f"• Selling Rate: {item['sellingRate']} units/day\n"
                response += f"• Location: {item['location']}\n"
                response += f"• Runs Out In: {days_left} days\n"
                response += f"• Suggested Reorder: {item['reorderQuantity']} units\n"

                if item.get("expiryDate"):
                    response += f"• Expires: {item['expiryDate']}\n"

                if days_left <= 3:
                    response += f"\n⚠️ ACTION NEEDED: Reorder immediately!"
                elif days_left <= 7:
                    response += f"\n📋 Plan to reorder this week"

                suggestions = ["Add to reorder list", "Check supplier", "Set up auto-reorder"]
                data = item
            else:
                response = f"❌ SKU {sku} not found in inventory. Please check the SKU number."
                suggestions = ["View all inventory", "Search by name"]
                data = None
        else:
            # General stock alert summary
            low_stock = get_low_stock_items()
            expiring = get_expiring_items()

            response = "🔔 Stock Alerts Summary:\n\n"

            if low_stock:
                most_critical = sorted(low_stock, key=lambda x: calculate_days_until_out_of_stock(x))[:3]
                response += "⚠️ Urgent Attention Needed:\n"
                for item in most_critical:
                    days_left = calculate_days_until_out_of_stock(item)
                    response += f"  • {item['sku']}: {days_left} days until stock-out ({item['currentStock']} units left)\n"

            if expiring:
                response += f"\n📅 Expiring Soon ({len(expiring)} items):\n"
                for item in expiring:
                    days_until_expiry = (datetime.fromisoformat(item['expiryDate']) - datetime.utcnow()).days
                    response += f"  • {item['sku']}: Expires in {days_until_expiry} days\n"

            suggestions = ["View detailed alerts", "Create reorder list", "Set up notifications"]
            data = {
                "lowStockItems": low_stock,
                "expiringItems": expiring,
            }

    elif intent == "optimize":
        response = "🚀 Starting optimization... I'll analyze pending orders and assign them to the best available workers based on zone proximity, efficiency scores, and urgency."
        suggestions = ["View progress", "Explain decisions"]
        data = {"optimizationStarted": True, "estimatedTimeSeconds": 3}

    elif intent == "explain":
        response = "🧠 I make decisions using:\n• Zone proximity (minimize travel time)\n• Worker efficiency scores\n• Order priority (due date, customer tier)\n• Current workload balance\n\nWant me to explain a specific decision?"
        suggestions = ["Explain last optimization", "Show worker efficiency"]
        data = None

    elif intent == "predict":
        response = "📈 Based on current trends:\n• Tomorrow's estimated volume: 150-180 orders\n• Peak hours: 9-11 AM, 2-4 PM\n• Recommended staff: 10-12 workers\n• Predicted completion time: 4.5 hours"
        suggestions = ["View forecast", "Adjust staffing"]
        data = {"forecast": {"orders": "150-180", "peakHours": ["9-11 AM", "2-4 PM"]}}

    elif intent == "my_tasks":
        response = "📋 Your assigned tasks:\n1. Order #2347 - 3 items in Zone A (ETA: 5 min)\n2. Order #2351 - 2 items in Zone B (ETA: 8 min)\n\nYou're performing 15% above average today! Great work! 💪"
        suggestions = ["Mark complete", "Need help"]
        data = {"tasks": [{"id": "2347", "zone": "A", "items": 3}]}

    elif intent == "help":
        response = "🆘 I can help you with:\n• 📊 Checking warehouse status\n• 📦 Inventory monitoring & stock alerts\n• 🚀 Running optimizations\n• 🧠 Explaining decisions\n• 📈 Predicting workload\n\nWhat do you need help with?"
        suggestions = ["Check status", "Inventory check", "Run optimization"]
        data = None

    else:
        response = "👋 Hi! I'm your WOS AI assistant. I can help you with warehouse operations, inventory monitoring, and task optimization. What would you like to do?"
        suggestions = ["Check inventory", "Low stock alerts", "Optimize now", "My tasks"]
        data = None

    return response, suggestions, data


# In-memory activity log (replace with database in production)
activity_log: List[Dict[str, Any]] = [
    {
        "timestamp": datetime.utcnow().isoformat(),
        "type": "optimization",
        "description": "Completed optimization run",
        "details": {"tasksCreated": 5, "timeSavedSeconds": 180},
    },
    {
        "timestamp": datetime.utcnow().isoformat(),
        "type": "assignment",
        "description": "Assigned Order #2341 to Sarah",
        "details": {
            "reason": "zone_proximity",
            "confidence": 0.95,
            "worker": "Sarah",
            "zone": "A",
        },
    },
    {
        "timestamp": datetime.utcnow().isoformat(),
        "type": "priority_change",
        "description": "Boosted priority for Order #2342",
        "details": {"reason": "VIP customer + urgent due date", "newPriority": 95},
    },
]

# Mock inventory data (replace with database in production)
inventory_data: List[Dict[str, Any]] = [
    {
        "sku": "SKU-001",
        "name": "Wireless Mouse",
        "currentStock": 15,
        "reorderPoint": 20,
        "reorderQuantity": 50,
        "sellingRate": 5,  # units per day
        "location": "A-12-3",
        "expiryDate": None,
        "status": "low_stock",
    },
    {
        "sku": "SKU-002",
        "name": "Mechanical Keyboard",
        "currentStock": 8,
        "reorderPoint": 15,
        "reorderQuantity": 30,
        "sellingRate": 3,
        "location": "B-08-1",
        "expiryDate": None,
        "status": "critical",
    },
    {
        "sku": "SKU-003",
        "name": "USB-C Hub",
        "currentStock": 0,
        "reorderPoint": 25,
        "reorderQuantity": 50,
        "sellingRate": 8,
        "location": "C-05-2",
        "expiryDate": None,
        "status": "out_of_stock",
    },
    {
        "sku": "SKU-004",
        "name": "Monitor Stand",
        "currentStock": 45,
        "reorderPoint": 20,
        "reorderQuantity": 40,
        "sellingRate": 4,
        "location": "A-15-4",
        "expiryDate": None,
        "status": "ok",
    },
    {
        "sku": "SKU-005",
        "name": "Webcam HD",
        "currentStock": 12,
        "reorderPoint": 30,
        "reorderQuantity": 60,
        "sellingRate": 6,
        "location": "B-12-1",
        "expiryDate": "2026-05-15",
        "status": "low_stock",
    },
]


def get_stock_status(sku: str) -> Optional[Dict[str, Any]]:
    """Get stock status for a specific SKU."""
    for item in inventory_data:
        if item["sku"] == sku:
            return item
    return None


def get_low_stock_items() -> List[Dict[str, Any]]:
    """Get all items below reorder point."""
    return [item for item in inventory_data if item["currentStock"] <= item["reorderPoint"]]


def get_out_of_stock_items() -> List[Dict[str, Any]]:
    """Get all out of stock items."""
    return [item for item in inventory_data if item["currentStock"] == 0]


def get_expiring_items() -> List[Dict[str, Any]]:
    """Get items expiring within 7 days."""
    expiring = []
    for item in inventory_data:
        if item.get("expiryDate"):
            expiry = datetime.fromisoformat(item["expiryDate"])
            if (expiry - datetime.utcnow()).days <= 7:
                expiring.append(item)
    return expiring


def calculate_days_until_out_of_stock(item: Dict[str, Any]) -> int:
    """Calculate days until stock runs out based on selling rate."""
    if item["sellingRate"] == 0:
        return 999  # Never runs out
    return int(item["currentStock"] / item["sellingRate"])


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    Process user chat message and generate AI response.

    Uses pattern matching to detect intent and generate appropriate responses.
    """
    intent = detect_intent(request.message)
    response_text, suggestions, data = generate_response(
        intent, request.message, request.userRole, request.userId
    )

    # Log activity
    if intent in ["optimize", "help"]:
        activity_log.append(
            {
                "timestamp": datetime.utcnow().isoformat(),
                "type": "optimization" if intent == "optimize" else "general",
                "description": f"User {request.userRole} triggered: {intent}",
                "details": {"message": request.message},
            }
        )

    return ChatResponse(response=response_text, intent=intent, data=data, suggestions=suggestions)


@router.get("/status", response_model=AgentStatusResponse)
async def get_agent_status():
    """
    Get current AI agent status and statistics.
    """
    return AgentStatusResponse(
        status="idle",
        lastOptimizationRun=datetime.utcnow().isoformat(),
        tasksCreatedToday=23,
        uptimeSeconds=3600.0,
    )


@router.get("/activity-log", response_model=ActivityLogResponse)
async def get_activity_log(limit: int = 10):
    """
    Get recent AI agent activity and decisions.
    """
    activities = activity_log[-limit:]
    return ActivityLogResponse(activities=activities, total=len(activity_log))


@router.get("/inventory/status")
async def get_inventory_status():
    """
    Get overall inventory status and alerts.
    """
    low_stock = get_low_stock_items()
    out_of_stock = get_out_of_stock_items()
    expiring = get_expiring_items()

    return {
        "totalSKUs": len(inventory_data),
        "lowStockCount": len(low_stock),
        "outOfStockCount": len(out_of_stock),
        "expiringCount": len(expiring),
        "alerts": {
            "lowStock": [{"sku": item["sku"], "name": item["name"], "currentStock": item["currentStock"], "reorderPoint": item["reorderPoint"]} for item in low_stock],
            "outOfStock": [{"sku": item["sku"], "name": item["name"], "location": item["location"]} for item in out_of_stock],
            "expiring": [{"sku": item["sku"], "name": item["name"], "expiryDate": item["expiryDate"]} for item in expiring],
        },
        "lastUpdated": datetime.utcnow().isoformat(),
    }


@router.get("/inventory/item/{sku}")
async def get_inventory_item(sku: str):
    """
    Get detailed information for a specific inventory item.
    """
    item = get_stock_status(sku)

    if not item:
        raise HTTPException(status_code=404, detail=f"SKU {sku} not found")

    days_until_out = calculate_days_until_out_of_stock(item)

    return {
        **item,
        "daysUntilStockOut": days_until_out,
        "urgency": "critical" if item["status"] == "critical" else "low" if item["status"] == "low_stock" else "normal",
        "recommendedAction": "Reorder immediately" if days_until_out <= 3 else "Plan to reorder" if days_until_out <= 7 else "Monitor",
    }


@router.post("/inventory/reorder-list")
async def generate_reorder_list():
    """
    Generate a list of items that need to be reordered.
    """
    low_stock = get_low_stock_items()

    reorder_list = []
    for item in sorted(low_stock, key=lambda x: calculate_days_until_out_of_stock(x)):
        days_left = calculate_days_until_out_of_stock(item)
        reorder_list.append({
            "sku": item["sku"],
            "name": item["name"],
            "currentStock": item["currentStock"],
            "reorderQuantity": item["reorderQuantity"],
            "daysUntilStockOut": days_left,
            "urgency": "critical" if days_left <= 3 else "high" if days_left <= 7 else "medium",
            "location": item["location"],
            "estimatedCost": item["reorderQuantity"] * 25,  # Mock cost calculation
        })

    return {
        "reorderList": reorder_list,
        "totalItems": len(reorder_list),
        "estimatedTotalCost": sum(item["estimatedCost"] for item in reorder_list),
        "generatedAt": datetime.utcnow().isoformat(),
    }


@router.post("/feedback")
async def submit_feedback(
    decisionId: str,
    feedback: Literal["helpful", "not_helpful", "incorrect"],
    comment: Optional[str] = None,
):
    """
    Submit feedback on AI agent decisions for continuous improvement.
    """
    # Log feedback (in production, save to database)
    activity_log.append(
        {
            "timestamp": datetime.utcnow().isoformat(),
            "type": "general",
            "description": f"Feedback received: {feedback}",
            "details": {"decisionId": decisionId, "comment": comment},
        }
    )

    return {"message": "Thank you for your feedback!"}
