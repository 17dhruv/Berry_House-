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
        response = "🆘 I can help you with:\n• Checking warehouse status\n• Running optimizations\n• Explaining decisions\n• Predicting workload\n\nWhat do you need help with?"
        suggestions = ["Show status", "Run optimization"]
        data = None

    else:
        response = f"👋 Hi! I'm your WOS AI assistant. I can help you check status, optimize tasks, and explain decisions. What would you like to do?"
        suggestions = ["Check status", "Optimize now", "My tasks"]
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
