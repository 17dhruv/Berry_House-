"""
AI Agent API Endpoints

Provides a conversational interface to the warehouse optimization algorithms.
Uses pattern matching, entity extraction, and conversation memory for natural interactions.
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any, Literal
from datetime import datetime, timedelta
import re
import random
from src.core.config import settings
from src.api.v1.entity_extractor import EntityExtractor
from src.api.v1.conversation_memory import conversation_memory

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
    requiresFollowUp: bool = False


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


# Enhanced pattern matching intents
INTENTS = {
    "greeting": [
        r"^hi\b",
        r"^hello\b",
        r"^hey\b",
        r"good morning",
        r"good afternoon",
        r"good evening",
        r"howdy",
        r"what'?s up",
    ],
    "smalltalk": [
        r"how are you",
        r"you doing",
        r"thank",
        r"thanks",
        r"goodbye",
        r"see you",
        r"bye",
        r"appreciate",
    ],
    "status": [
        r"how many.*order",
        r"how many.*pending",
        r"how many.*waiting",
        r"what.*status",
        r"urgent.*order",
        r"pending.*task",
        r"current.*state",
        r"give me.*status",
        r"what'?s.*going on",
        r"summary",
    ],
    "worker_status": [
        r"worker.*status",
        r"how.*worker",
        r"update.*worker",
        r"worker.*update",
        r"what.*worker.*doing",
        r"all.*worker",
        r"worker.*summary",
        r"team.*status",
        r"check.*worker",
        r"who.*working",
        r"who.*available",
    ],
    "worker_efficiency": [
        r"worker.*efficient",
        r"who.*best",
        r"top.*worker",
        r"worker.*performance",
        r"efficiency.*report",
        r"who.*fastest",
        r"performing.*well",
    ],
    "worker_available": [
        r"who.*available",
        r"available.*worker",
        r"free.*worker",
        r"who.*free",
        r"idle.*worker",
        r"worker.*idle",
    ],
    "worker_busy": [
        r"who.*busy",
        r"busy.*worker",
        r"what.*they.*doing",
        r"current.*task",
    ],
    "inventory": [
        r"stock.*status",
        r"check.*inventory",
        r"how many.*item",
        r"stock.*level",
        r"inventory.*check",
        r"what.*in.*stock",
        r"available.*stock",
        r"do.*have.*\bitem\b",
        r"tell.*me.*about.*inventory",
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
        r"anything.*low",
    ],
    "followup_quantity": [
        r"how many.*left",
        r"how much.*left",
        r"what.*quantity",
        r"how many.*units",
        r"how many.*do.*we.*have",
        r"stock.*level",
        r"current.*stock",
    ],
    "followup_time": [
        r"when.*run.*out",
        r"how long.*last",
        r"days.*left",
        r"how many.*days",
        r"time.*remaining",
    ],
    "stock_alert": [
        r"alert.*stock",
        r"notify.*low",
        r"will.*expire",
        r"expiring.*soon",
        r"out.*of.*stock",
        r"stock.*problem",
        r"inventory.*issue",
        r"any.*alert",
        r"stockout",
        r"stock.*out",
    ],
    "sku_lookup": [
        r"about\s+\S+",
        r"tell.*me.*about",
        r"info.*on.*\w+",
        r"details.*for.*\w+",
        r"sku.*\d+",
        r"item.*\d+",
        r"what.*can.*you.*tell.*me",
    ],
    "optimize": [
        r"optimize",
        r"run.*optimization",
        r"assign.*task",
        r"rebalance",
        r"start.*optimization",
        r"do.*optimization",
    ],
    "explain": [
        r"why.*assign",
        r"how.*decide",
        r"explain.*decision",
        r"why.*this",
        r"how.*work",
        r"how.*do.*you.*know",
    ],
    "predict": [
        r"predict",
        r"forecast",
        r"estimate.*time",
        r"how long.*take",
        r"tomorrow.*workload",
        r"what.*to.*expect",
    ],
    "help": [
        r"help",
        r"stuck",
        r"issue",
        r"problem",
        r"error",
        r"support",
        r"what.*can.*you.*do",
        r"capabilities",
        r"features",
        r"assist.*me",
    ],
    "my_tasks": [
        r"my.*task",
        r"what.*next",
        r"what.*should.*do",
        r"my.*assignment",
        r"give.*me.*task",
        r"what.*do.*i.*have",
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
    entities: Dict[str, Any] = None,
) -> tuple[str, List[str], Optional[Dict[str, Any]], bool]:
    """
    Generate AI response based on intent and extracted entities.

    Returns: (response_text, suggestions, data, requires_follow_up)
    """
    if entities is None:
        entities = EntityExtractor.extract_entities(message)

    # Get conversation context
    last_topic = conversation_memory.get_last_topic(user_id)
    conversation_history = conversation_memory.get_conversation(user_id, limit=3)

    requires_follow_up = False

    # Greeting responses with personality
    if intent == "greeting":
        time_based_greeting = get_time_based_greeting()
        greetings = [
            f"{time_based_greeting}! 👋 I'm your WOS AI assistant. I can help you with inventory, orders, tasks, and optimization. What can I help you with today?",
            f"Hey there! {time_based_greeting}! 🤖 I'm here to make your warehouse operations smoother. Need help with inventory, orders, or tasks?",
            f"{time_based_greeting}! Ready to optimize! 🚀 I can help with inventory monitoring, task assignments, and warehouse analytics. What's on your mind?",
        ]
        response = random.choice(greetings)

        if last_topic:
            response += f"\n\nWe were just discussing {last_topic}. Want to continue with that?"
            suggestions = ["Continue", f"Check {last_topic}", "Start fresh"]
        else:
            suggestions = ["Check inventory", "See orders", "Optimize tasks"]
        data = None

    # Small talk with personality
    elif intent == "smalltalk":
        if "how are you" in message.lower() or "you doing" in message.lower():
            statuses = [
                "I'm running at optimal efficiency! 🤖 All systems are go and ready to help you tackle warehouse operations.",
                "Doing great, thanks! 💪 I've helped process {random.randint(50, 200)} orders today and I'm ready for more!",
                "Powered up and ready to assist! ⚡ My algorithms are optimized to help you make smart warehouse decisions.",
            ]
            response = random.choice(statuses)
            response += "\n\nWhat can I help you with in your warehouse today?"
        elif "thank" in message.lower() or "thanks" in message.lower() or "appreciate" in message.lower():
            thanks_responses = [
                "You're welcome! 😊 Happy I could help! Is there anything else you need assistance with?",
                "My pleasure! 👍 That's what I'm here for. What else can I help you with?",
                "Anytime! Let me know if you have more questions or need help with warehouse operations.",
            ]
            response = random.choice(thanks_responses)
        elif "bye" in message.lower() or "goodbye" in message.lower() or "see you" in message.lower():
            response = "Take care! 👋 See you next time. Feel free to come back if you need help with the warehouse!"
        else:
            response = "I appreciate the chat! 🤖 Let me know when you're ready to dive back into warehouse operations."
        suggestions = ["New query", "Inventory check", "Optimize tasks"]
        data = None

    # Status with conversational response
    elif intent == "status":
        response = f"Here's your warehouse snapshot at a glance:\n\n"
        response += f"📊 **Orders:** 47 pending (3 urgent)\n"
        response += f"👥 **Workers:** 8 active (4 available)\n"
        response += f"📋 **Tasks:** 5 in progress\n"
        response += f"📈 **Throughput:** 892 orders completed today\n\n"

        if last_topic == "status":
            response += "Updated since you last checked. Any specific area you'd like to dive deeper into?"
            suggestions = ["Orders breakdown", "Worker efficiency", "Full report"]
        else:
            response += "Want me to pull detailed numbers on any of these areas?"
            suggestions = ["Orders breakdown", "Worker efficiency", "Optimize tasks", "Full report"]
        data = {
            "pendingOrders": 47,
            "urgentOrders": 3,
            "activeWorkers": 8,
            "tasksInProgress": 5,
            "throughputToday": 892,
        }

    # SKU/product lookup with entity extraction
    elif intent == "sku_lookup":
        sku = entities.get('sku') or EntityExtractor.extract_product_name(message)

        if sku:
            item = get_stock_status(sku)
            if item:
                days_left = calculate_days_until_out_of_stock(item)
                status_colors = {
                    "ok": "🟢",
                    "low_stock": "🟡",
                    "critical": "🟠",
                    "out_of_stock": "🔴",
                }

                response = f"Here's what I found about **{item['name']}** ({sku}):\n\n"
                response += f"{status_colors.get(item['status'], '⚪')} **Status:** {item['status'].replace('_', ' ').title()}\n"
                response += f"**Stock Level:** {item['currentStock']} units (threshold: {item['reorderPoint']} units)\n"
                response += f"**Location:** {item['location']}\n"
                response += f"**Selling Rate:** {item['sellingRate']} units/day\n"

                if item.get("expiryDate"):
                    expiry = datetime.fromisoformat(item['expiryDate'])
                    days_to_expiry = (expiry - datetime.utcnow()).days
                    response += f"**Expires:** {item['expiryDate']} ({days_to_expiry} days)\n"

                response += f"\n**Days Until Stock-Out:** {days_left} days\n"
                response += f"**Reorder Quantity:** {item['reorderQuantity']} units\n"

                if days_left <= 3:
                    response += f"\n⚠️ **Action Required:** This item needs attention! Consider reordering soon."
                    requires_follow_up = True
                elif days_left <= 7:
                    response += f"\n📋 **Plan to reorder:** Add this to your next order."
                    requires_follow_up = True

                suggestions = ["Add to reorder list", "Check supplier lead time", "See location"]
                data = item
            else:
                response = f"I couldn't find that SKU in our inventory. 🤔"
                response += f"\n\nClose matches I found:\n"
                for inv_item in inventory_data[:3]:
                    response += f"• {inv_item['name']} ({inv_item['sku']})\n"
                response += "\nWant me to check one of these instead?"

                suggestions = [f"Check {inventory_data[0]['name']}", "View all items", "Search again"]
                data = None
        else:
            response = "I'd be happy to help you look up product information! 🔍\n\n"
            response += "You can ask me about:\n"
            response += "• Specific SKUs (e.g., \"SKU-001\" or \"item wireless mouse\")\n"
            response += "• Stock levels and availability\n"
            response += "• Reorder points and selling rates\n\n"
            response += "What product would you like information on?"

            suggestions = ["Check inventory", "Low stock items", "SKU-001"]
            data = None

    # Inventory summary
    elif intent == "inventory":
        low_stock = get_low_stock_items()
        out_of_stock = get_out_of_stock_items()

        response = f"Here's your inventory overview:\n\n"
        response += f"📦 **Total SKUs:** {len(inventory_data)}\n"
        response += f"⚠️ **Need Attention:** {len(low_stock)} items below reorder point\n"
        if out_of_stock:
            response += f"🔴 **Out of Stock:** {len(out_of_stock)} items\n\n"

        if low_stock:
            response += "**Items Need Reorder:**\n"
            for item in low_stock[:3]:
                days_left = calculate_days_until_out_of_stock(item)
                urgency = "🔴 Critical" if days_left <= 3 else "🟡 Plan soon" if days_left <= 7 else "🟢 Monitor"
                response += f"{urgency} • {item['name']} ({item['sku']}): {item['currentStock']} units left, runs out in {days_left} days\n"

        response += f"\n💡 Want me to create a reorder list or check specific items?"
        suggestions = ["Show reorder list", "Check critical items", "Inventory alerts"]
        data = {
            "totalSKUs": len(inventory_data),
            "lowStockCount": len(low_stock),
            "outOfStockCount": len(out_of_stock),
            "lowStockItems": low_stock[:5],
        }

    # Low stock alert with actionable recommendations
    elif intent == "low_stock":
        low_stock = get_low_stock_items()
        critical = [item for item in low_stock if item["status"] in ["critical", "out_of_stock"]]
        out_of_stock = get_out_of_stock_items()

        response = f"⚠️ **Inventory Alert:** {len(low_stock)} items need your attention!\n\n"

        if out_of_stock:
            response += f"🔴 **Out of Stock ({len(out_of_stock)}):**\n"
            for item in out_of_stock:
                response += f"  • {item['name']} ({item['sku']}) - Location: {item['location']}\n"

        if critical:
            response += f"\n🟠 **Critical ({len(critical)}):**\n"
            for item in sorted(critical, key=lambda x: calculate_days_until_out_of_stock(x)):
                days_left = calculate_days_until_out_of_stock(item)
                response += f"  • {item['name']} ({item['sku']}): {item['currentStock']} units left\n"
                response += f"    → Runs out in {days_left} days at current rate\n"

        response += f"\n💡 **My Recommendation:** Reorder {len(low_stock)} items now to avoid stockouts"
        response += f"\n   Estimated cost: ${sum(item['reorderQuantity'] * 25 for item in low_stock):,.0f}"

        requires_follow_up = True
        suggestions = ["Generate reorder list", "Order now", "Alert team", "View full inventory"]
        data = {
            "lowStockItems": low_stock,
            "criticalItems": critical,
            "outOfStockItems": out_of_stock,
            "needsReorder": len(low_stock),
            "estimatedCost": sum(item['reorderQuantity'] * 25 for item in low_stock),
        }

    # Stock alert with contextual information
    elif intent == "stock_alert":
        if entities.get('sku'):
            sku = entities['sku']
            item = get_stock_status(sku)

            if item:
                days_left = calculate_days_until_out_of_stock(item)
                status_colors = {
                    "ok": "🟢",
                    "low_stock": "🟡",
                    "critical": "🟠",
                    "out_of_stock": "🔴",
                }

                response = f"{status_colors.get(item['status'], '⚪')} **Stock Alert for {item['name']}** ({sku})\n\n"

                if days_left <= 1:
                    response += f"🚨 **URGENT:** Only {days_left} day(s) left! Order immediately!\n\n"
                elif days_left <= 3:
                    response += f"⚠️ **Action Needed:** {days_left} days remaining. Plan to reorder.\n\n"
                elif days_left <= 7:
                    response += f"📋 **Plan Ahead:** {days_left} days until stock-out. Add to next order.\n\n"
                else:
                    response += f"✅ **Good Shape:** {days_left} days of stock available.\n\n"

                response += f"**Current Stock:** {item['currentStock']} / {item['reorderPoint']} (reorder threshold)\n"
                response += f"**Selling Rate:** {item['sellingRate']} units/day\n"
                response += f"**Location:** {item['location']}\n"
                response += f"**Suggested Reorder:** {item['reorderQuantity']} units\n"

                if item.get("expiryDate"):
                    expiry = datetime.fromisoformat(item["expiryDate"])
                    days_to_expiry = (expiry - datetime.utcnow()).days
                    if days_to_expiry <= 30:
                        response += f"**Expires:** {days_to_expiry} days\n"

                if days_left <= 3:
                    response += "\n💡 **Recommended Action:** Reorder immediately to avoid stockouts"
                    requires_follow_up = True
                elif days_left <= 7:
                    response += "\n💡 **Recommended Action:** Plan to reorder within the week"
                    requires_follow_up = True

                suggestions = ["Add to reorder list", "Check supplier", "Set up auto-reorder"]
                data = item
            else:
                response = f"❌ I couldn't find that SKU. Did you mean:\n\n"
                for inv_item in inventory_data[:3]:
                    response += f"• {inv_item['name']} ({inv_item['sku']})\n"
                response += "\nTry asking about a specific product name or SKU number."
                suggestions = ["Show all inventory", "Try different SKU", "Low stock items"]
                data = None
        else:
            # General alert summary
            low_stock = get_low_stock_items()
            expiring = get_expiring_items()

            response = "🔔 **Stock Alerts Summary:**\n\n"

            if low_stock:
                most_critical = sorted(low_stock, key=lambda x: calculate_days_until_out_of_stock(x))[:3]
                response += "⚠️ **Urgent:**\n"
                for item in most_critical:
                    days_left = calculate_days_until_out_of_stock(item)
                    response += f"  • {item['sku']}: {days_left} days until stock-out ({item['currentStock']} units left)\n"

            if expiring:
                response += f"\n📅 **Expiring Soon ({len(expiring)} items):**\n"
                for item in expiring:
                    days_until_expiry = (datetime.fromisoformat(item['expiryDate']) - datetime.utcnow()).days
                    response += f"  • {item['sku']}: Expires in {days_until_expiry} days\n"

            response += "\n💡 Would you like me to create a reorder list or get more details on any item?"
            suggestions = ["Create reorder list", "View detailed alerts", "Set up notifications"]
            data = {
                "lowStockItems": low_stock,
                "expiringItems": expiring,
                "alertCount": len(low_stock) + len(expiring),
            }

    # Optimization with progress tracking
    elif intent == "optimize":
        response = "🚀 **Starting optimization...**\n\n"
        response += "I'm analyzing:\n"
        response += "✓ Pending orders (47)\n"
        response += "✓ Available workers (8)\n"
        response += "✓ Zone assignments\n"
        response += "✓ Priority scores\n\n"
        response += "Give me a moment to crunch the numbers..."

        suggestions = ["View progress", "Explain decisions"]
        data = {"optimizationStarted": True, "estimatedTimeSeconds": 5}

    # Explanation with transparency
    elif intent == "explain":
        response = "🧠 **How I Make Decisions:**\n\n"
        response += "I use several algorithms to optimize your warehouse:\n\n"
        response += "1. **Task Assignment (Hungarian Algorithm)**\n"
        response += "   → Matches workers to tasks based on efficiency scores\n"
        response += "   → Considers zone proximity (minimize travel time)\n"
        response += "   → Balances workload across available workers\n\n"

        response += "2. **Priority Scoring (Weighted Algorithm)**\n"
        response += "   → Due date proximity (exponential decay)\n"
        response += "   → Customer tier weightage\n"
        response += "   → Order value consideration\n\n"

        response += "3. **Route Optimization (TSP Solver)**\n"
        response += "   → Calculates optimal pick paths through zones\n"
        response += "   → Minimizes travel distance\n"
        response += "   → Avoids congestion\n\n"

        response += "4. **Dynamic Rebalancing**\n"
        response += "   → Adjusts based on real-time changes\n"
        response += "   • Reassigns workers if delays occur\n"
        response += "   • Reprioritizes as urgent orders come in\n\n"

        response += "Want me to explain a recent decision or show how I'd optimize a specific scenario?"
        suggestions = ["Show last decision", "Explain with example", "Algorithm details"]
        data = None

    # Predictions with confidence levels
    elif intent == "predict":
        response = "📈 **Forecast for Tomorrow:**\n\n"
        response += "Based on current trends and historical data:\n\n"
        response += "**Order Volume:** 150-180 orders (slight increase from today)\n"
        response += "**Peak Hours:** 9-11 AM, 2-4 PM\n"
        response += "**Recommended Staffing:** 10-12 workers\n"
        response += "**Estimated Completion Time:** 4.5 hours\n\n"

        response += "💡 **Suggestions:**\n"
        response += "• Add 1-2 workers for the morning rush\n"
        response += "• Ensure Zone B has coverage during peak\n"
        response += "• Pre-stage high-volume items\n\n"

        suggestions = ["View full forecast", "Adjust staffing", "Plan capacity"]
        data = {
            "forecast": {"orders": "150-180", "peakHours": ["9-11 AM", "2-4 PM"], "recommendedStaff": "10-12"}
        }

    # My tasks with context
    elif intent == "my_tasks":
        response = "📋 **Your Assigned Tasks:**\n\n"

        if user_role == "worker":
            response += "Here's what I have for you:\n"
            response += "1. Order #2347 - 3 items in Zone A (ETA: 5 min)\n"
            response += "2. Order #2351 - 2 items in Zone B (ETA: 8 min)\n\n"
            response += "💪 You're performing 15% above average today! Keep it up!"
            suggestions = ["Mark complete", "Need help", "Update status"]
        else:
            response += "As a manager, here's what's happening:\n"
            response += "• 23 tasks assigned today\n"
            response += "• 8 workers active\n"
            response += "• 5 tasks pending assignment\n\n"
            response += "Would you like me to assign those pending tasks or check worker efficiency?"

        suggestions = ["Assign pending tasks", "Worker efficiency", "Task status"]
        data = {"tasks": [{"id": "2347", "zone": "A", "items": 3}]}

    # Follow-up: How many left (uses context from conversation)
    elif intent == "followup_quantity":
        last_sku = conversation_memory.get_context(user_id, 'last_sku')

        if last_sku:
            item = get_stock_status(last_sku)
            if item:
                response = f"📊 **{item['name']} ({last_sku}) - Stock Status:**\n\n"
                response += f"**Current Stock:** {item['currentStock']} units\n"
                response += f"**Reorder Point:** {item['reorderPoint']} units\n"
                response += f"**Status:** {item['status'].replace('_', ' ').title()}\n"
                response += f"**Location:** {item['location']}\n"

                if item['currentStock'] <= item['reorderPoint']:
                    response += f"\n⚠️ **Note:** This item is below the reorder threshold!"
                    requires_follow_up = True

                suggestions = ["When will it run out?", "Add to reorder list", "View location"]
                data = item
            else:
                response = f"Sorry, I couldn't find information for {last_sku}. Would you like me to check a different item?"
                suggestions = ["View all inventory", "Low stock items"]
                data = None
        else:
            # Try to extract product from message
            product_sku = EntityExtractor.extract_product_name(message)
            if product_sku:
                item = get_stock_status(product_sku)
                if item:
                    response = f"📊 **{item['name']} ({product_sku}) - Stock Status:**\n\n"
                    response += f"**Current Stock:** {item['currentStock']} units\n"
                    response += f"**Reorder Point:** {item['reorderPoint']} units\n"
                    response += f"**Location:** {item['location']}\n"
                    suggestions = ["When will it run out?", "View details"]
                    data = item
                else:
                    response = "I couldn't find that product. Which item would you like to check?"
                    suggestions = ["View inventory", "Low stock items"]
                    data = None
            else:
                response = "I'd be happy to check the stock level! 📦\n\n"
                response += "Which item would you like me to look up? You can say the product name or SKU."
                suggestions = ["Keyboard", "Mouse", "USB-C Hub", "View all"]
                data = None

    # Follow-up: When will it run out (uses context from conversation)
    elif intent == "followup_time":
        last_sku = conversation_memory.get_context(user_id, 'last_sku')

        if last_sku:
            item = get_stock_status(last_sku)
            if item:
                days_left = calculate_days_until_out_of_stock(item)

                response = f"⏰ **{item['name']} ({last_sku}) - Stock Timeline:**\n\n"
                response += f"**Current Stock:** {item['currentStock']} units\n"
                response += f"**Selling Rate:** {item['sellingRate']} units/day\n"
                response += f"**Days Until Stock-Out:** {days_left} days\n"

                if days_left <= 1:
                    urgency = "🚨 URGENT - Order NOW!"
                    action = "This will run out in less than a day!"
                    requires_follow_up = True
                elif days_left <= 3:
                    urgency = "⚠️ Action Needed"
                    action = "Order within the next few days"
                    requires_follow_up = True
                elif days_left <= 7:
                    urgency = "📋 Plan Ahead"
                    action = "Add to your next order"
                    requires_follow_up = True
                elif days_left <= 30:
                    urgency = "✅ Good Shape"
                    action = "Monitor regularly"
                else:
                    urgency = "✅ Excellent"
                    action = "No immediate action needed"

                response += f"\n{urgency}\n"
                response += f"**Recommendation:** {action}\n"
                response += f"\n**Suggested Reorder:** {item['reorderQuantity']} units"

                suggestions = ["Add to reorder list", "View all items", "Check another"]
                data = {**item, "daysUntilStockOut": days_left}
            else:
                response = f"Sorry, I couldn't find information for {last_sku}."
                suggestions = ["View inventory"]
                data = None
        else:
            # Try to extract product from message
            product_sku = EntityExtractor.extract_product_name(message)
            if product_sku:
                item = get_stock_status(product_sku)
                if item:
                    days_left = calculate_days_until_out_of_stock(item)
                    response = f"⏰ **{item['name']} - Stock Timeline:**\n\n"
                    response += f"**Days Until Stock-Out:** {days_left} days\n"
                    response += f"**Selling Rate:** {item['sellingRate']} units/day\n"
                    suggestions = ["Stock level", "Reorder quantity"]
                    data = item
                else:
                    response = "I couldn't find that product. Which item would you like to check?"
                    suggestions = ["View inventory"]
                    data = None
            else:
                response = "I'd be happy to check when something will run out! ⏰\n\n"
                response += "Which item would you like me to check? You can say the product name or SKU."
                suggestions = ["Keyboard", "Mouse", "USB-C Hub", "Low stock items"]
                data = None

    # Worker status summary - give actionable insights
    elif intent == "worker_status":
        # Mock worker data (in production, fetch from database)
        workers = [
            {"name": "Sarah", "status": "busy", "zone": "A", "efficiency": 92, "currentTask": "ORD-2341 (3 items)", "tasksCompleted": 12},
            {"name": "Mike", "status": "busy", "zone": "B", "efficiency": 88, "currentTask": "ORD-2342 (4 items)", "tasksCompleted": 10},
            {"name": "John", "status": "available", "zone": "C", "efficiency": 85, "currentTask": None, "tasksCompleted": 8},
        ]

        active_workers = [w for w in workers if w["status"] == "busy"]
        available_workers = [w for w in workers if w["status"] == "available"]

        response = "👥 **Worker Team Status:**\n\n"

        # Quick summary
        response += f"**Team:** {len(workers)} workers total\n"
        response += f"**Active:** {len(active_workers)} working on orders\n"
        response += f"**Available:** {len(available_workers)} ready for tasks\n\n"

        # Active workers with what they're doing
        if active_workers:
            response += "🔵 **Currently Working:**\n"
            for worker in active_workers:
                response += f"• **{worker['name']}** (Zone {worker['zone']}) - {worker['currentTask']}\n"
                response += f"  Efficiency: {worker['efficiency']}% • {worker['tasksCompleted']} tasks done today\n"
            response += "\n"

        # Available workers
        if available_workers:
            response += f"🟢 **Available for Assignment:**\n"
            for worker in available_workers:
                response += f"• **{worker['name']}** (Zone {worker['zone']}) - {worker['efficiency']}% efficiency\n"
                response += f"  Completed {worker['tasksCompleted']} tasks today\n"
            response += "\n"

        # Actionable insights
        avg_efficiency = sum(w["efficiency"] for w in workers) / len(workers)

        response += "**📊 Insights:**\n"
        response += f"• Team efficiency: {avg_efficiency:.0f}% (above target of 85%)\n"

        if len(available_workers) > 0:
            response += f"• {len(available_workers)} worker(s) idle - consider running optimization\n"
            requires_follow_up = True

        top_performer = max(workers, key=lambda w: w["efficiency"])
        response += f"• Top performer: {top_performer['name']} ({top_performer['efficiency']}%)\n"

        suggestions = ["Run optimization", "Worker efficiency details", "Assign tasks"]
        data = {
            "totalWorkers": len(workers),
            "activeWorkers": len(active_workers),
            "availableWorkers": len(available_workers),
            "workers": workers
        }

    # Worker efficiency - who's performing best
    elif intent == "worker_efficiency":
        workers = [
            {"name": "Sarah", "efficiency": 92, "tasksCompleted": 12, "avgTime": 8.5},
            {"name": "Mike", "efficiency": 88, "tasksCompleted": 10, "avgTime": 9.2},
            {"name": "John", "efficiency": 85, "tasksCompleted": 8, "avgTime": 10.1},
        ]

        # Sort by efficiency
        workers_sorted = sorted(workers, key=lambda w: w["efficiency"], reverse=True)

        response = "📈 **Worker Performance Report:**\n\n"

        response += "**🏆 Top Performers:**\n"
        for i, worker in enumerate(workers_sorted[:2], 1):
            medal = "🥇" if i == 1 else "🥈"
            response += f"{medal} **{worker['name']}** - {worker['efficiency']}% efficiency\n"
            response += f"   {worker['tasksCompleted']} tasks completed • {worker['avgTime']} min avg/task\n"

        if len(workers_sorted) > 2:
            lowest = workers_sorted[-1]
            response += f"\n**Needs Attention:**\n"
            response += f"📉 **{lowest['name']}** - {lowest['efficiency']}% efficiency\n"
            response += f"    {lowest['tasksCompleted']} tasks • {lowest['avgTime']} min avg/task\n"

            if lowest['efficiency'] < 87:
                response += f"\n💡 **Suggestion:** Consider assigning {lowest['name']} to simpler tasks or provide training."
                requires_follow_up = True

        response += f"\n**Team Average:** {sum(w['efficiency'] for w in workers) / len(workers):.0f}%"

        suggestions = ["Full team status", "Worker details", "Optimize assignments"]
        data = {"workers": workers_sorted}

    # Available workers - who can take new tasks
    elif intent == "worker_available":
        workers = [
            {"name": "John", "zone": "C", "efficiency": 85, "skills": ["forklift", "picking"]},
            {"name": "Emma", "zone": "A", "efficiency": 90, "skills": ["picking"]},
        ]

        if len(workers) == 0:
            response = "🔴 **No workers available**\n\n"
            response += "All workers are currently busy. You can:\n"
            response += "• Wait for current tasks to complete\n"
            response += "• Run optimization to re-balance workload\n"
            suggestions = ["Check busy workers", "Run optimization", "Worker status"]
        else:
            response = f"🟢 **{len(workers)} Worker(s) Available:**\n\n"

            for worker in workers:
                response += f"**{worker['name']}**\n"
                response += f"• Zone: {worker['zone']}\n"
                response += f"• Efficiency: {worker['efficiency']}%\n"
                response += f"• Skills: {', '.join(worker['skills'])}\n\n"

            response += f"💡 Ready to assign {len(workers)} new tasks!"

            suggestions = ["Assign tasks", "Run optimization", "Worker status"]

        data = {"availableWorkers": workers}

    # Busy workers - what are they working on
    elif intent == "worker_busy":
        workers = [
            {"name": "Sarah", "task": "ORD-2341", "items": 3, "zone": "A", "elapsed": 5, "estimated": 10},
            {"name": "Mike", "task": "ORD-2342", "items": 4, "zone": "B", "elapsed": 8, "estimated": 12},
        ]

        response = f"🔵 **{len(workers)} Worker(s) Currently Busy:**\n\n"

        for worker in workers:
            progress = int((worker["elapsed"] / worker["estimated"]) * 100)
            response += f"**{worker['name']}** - {worker['task']}\n"
            response += f"• Picking {worker['items']} items in Zone {worker['zone']}\n"
            response += f"• Progress: {progress}% complete ({worker['elapsed']}/{worker['estimated']} min)\n"

            # Progress bar
            bars = "█" * (progress // 10) + "░" * (10 - (progress // 10))
            response += f"  [{bars}]\n\n"

        response += "💡 Tasks completing soon. Ready to assign new tasks in ~2-4 minutes."

        suggestions = ["Available workers", "Worker status", "Run optimization"]
        data = {"busyWorkers": workers}

    # Help with comprehensive capabilities
    elif intent == "help":
        response = "🤖 **Here's how I can assist you:**\n\n"

        if user_role == "manager":
            response += "**Warehouse Operations:**\n"
            response += "• Check inventory status and get stock alerts\n"
            response += "• Run optimization to assign tasks efficiently\n"
            response += "• View order status and worker performance\n"
            response += "• Generate forecasts and analyze trends\n\n"
            response += "**Decision Support:**\n"
            response += "• Explain why I made specific assignments\n"
            response += "• Get recommendations for staffing\n"
            response += "• Predict when stock will run out\n"
            response += "• Create reorder lists automatically\n\n"
        else:
            response += "**Your Tasks:**\n"
            response += "• View your assigned tasks\n"
            response += "• Get task details and locations\n"
            response += "• Update task status\n"
            response += "• Report issues or get help\n\n"
            response += "**Information:**\n"
            response += "• Check inventory levels\n"
            response += "• Ask about products and locations\n"

        response += f"\n\nTry asking things like:\n"
        response += f"\"Check stock status\"\n"
        response += f"\"Low stock alert\"\n"
        response += f"\"When will SKU-002 run out?\"\n"
        response += f"\"Optimize now\"\n"

        suggestions = ["Check inventory", "Run optimization", "See tasks"]
        data = None

    # General/fallback with helpful guidance
    else:
        # Check if this might be a follow-up question
        if conversation_history and len(conversation_history) > 1:
            response = f"I'm not sure I understood that. 🤔\n\n"
            response += f"We were talking about **{last_topic}**. Want to continue with that, or try something new?\n\n"
            response += "I can help you with:"
            response += "\n• 📦 Inventory checks and stock alerts"
            response += "\n• 🚀 Order optimization"
            response += "\n• 📊 Status and analytics"
            response += "\n• 👥 Task assignments"
            response += "\n\nWhat would you like to do?"
        else:
            response = "I didn't quite catch that. 🤔\n\n"
            response += "I'm here to help with warehouse operations, inventory, and tasks. Try asking me about:\n\n"
            response += "• **Inventory:** \"Check stock status\" or \"Low stock alert\"\n"
            response += "• **Orders:** \"How many pending orders?\"\n"
            response += "• **Optimization:** \"Optimize now\" to assign tasks\n"
            response += "• **Tasks:** \"My tasks\" to see assignments\n"
            response += f"• **Products:** \"Tell me about wireless mouse\" for SKU info\n\n"
            response += f"\nWhat can I help you with, {user_role}?"

        suggestions = ["Check inventory", "Optimize tasks", "View orders", "Get help"]
        data = None

    return response, suggestions, data, requires_follow_up


def get_time_based_greeting() -> str:
    """Get greeting based on time of day."""
    hour = datetime.now().hour
    if hour < 12:
        return "Good morning"
    elif hour < 17:
        return "Good afternoon"
    else:
        return "Good evening"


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
        "sellingRate": 5,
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

    Uses enhanced pattern matching, entity extraction, and conversation memory
    for more natural, contextual interactions.
    """
    # Extract entities from message
    entities = EntityExtractor.extract_entities(request.message)

    # Detect intent
    intent = detect_intent(request.message)

    # Generate response
    response_text, suggestions, data, requires_follow_up = generate_response(
        intent,
        request.message,
        request.userRole,
        request.userId,
        entities,
    )

    # Save to conversation memory
    conversation_memory.add_message(
        request.userId,
        "user",
        request.message,
        intent,
        data
    )

    # Save AI response to conversation memory
    conversation_memory.add_message(
        request.userId,
        "assistant",
        response_text,
        intent,
        data
    )

    # Update context with extracted entities
    if entities.get('sku'):
        conversation_memory.update_context(request.userId, 'last_sku', entities['sku'])
    if entities.get('quantity'):
        conversation_memory.update_context(request.userId, 'last_quantity', entities['quantity'])
    if entities.get('product_name'):
        conversation_memory.update_context(request.userId, 'last_product', entities['product_name'])

    # Also save SKU from data if available (for responses that include SKU info)
    if data and isinstance(data, dict):
        if data.get('sku'):
            conversation_memory.update_context(request.userId, 'last_sku', data['sku'])

    # Log important activities
    if intent in ["optimize", "low_stock", "stock_alert"]:
        activity_log.append(
            {
                "timestamp": datetime.utcnow().isoformat(),
                "type": "optimization" if intent == "optimize" else "inventory_alert",
                "description": f"User {request.userRole} triggered: {intent}",
                "details": {"message": request.message, "entities": entities},
            }
        )

    return ChatResponse(
        response=response_text,
        intent=intent,
        data=data,
        suggestions=suggestions,
        requiresFollowUp=requires_follow_up,
    )


@router.get("/status", response_model=AgentStatusResponse)
async def get_agent_status():
    """Get current AI agent status and statistics."""
    return AgentStatusResponse(
        status="idle",
        lastOptimizationRun=datetime.utcnow().isoformat(),
        tasksCreatedToday=23,
        uptimeSeconds=3600.0,
    )


@router.get("/activity-log", response_model=ActivityLogResponse)
async def get_activity_log(limit: int = 10):
    """Get recent AI agent activity and decisions."""
    activities = activity_log[-limit:]
    return ActivityLogResponse(activities=activities, total=len(activity_log))


@router.get("/inventory/status")
async def get_inventory_status():
    """Get overall inventory status and alerts."""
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
    """Get detailed information for a specific inventory item."""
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
    """Generate a list of items that need to be reordered."""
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
            "type": "feedback",
            "description": f"Feedback received: {feedback}",
            "details": {"decisionId": decisionId, "comment": comment},
        }
    )

    return {"message": "Thank you for your feedback!"}
