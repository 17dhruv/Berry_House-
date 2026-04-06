from fastapi import APIRouter
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, timedelta

router = APIRouter()


class OrderItem(BaseModel):
    sku: str
    quantity: int


class PriorityRequest(BaseModel):
    order: dict = Field(..., description="Order object with items, dueAt, customerTier, etc.")


class PriorityResponse(BaseModel):
    orderId: str
    priorityScore: int
    breakdown: dict
    timestamp: str


# Priority weights (configurable)
WEIGHTS = {
    "DUE_DATE": 0.4,
    "CUSTOMER_TIER": 0.25,
    "TOTAL_VALUE": 0.2,
    "SHIPPING_METHOD": 0.15,
}

# Customer tier scores
TIER_SCORES = {
    "bronze": 1,
    "silver": 2,
    "gold": 3,
    "platinum": 4,
}

# Shipping urgency scores
SHIPPING_SCORES = {
    "standard": 1,
    "express": 2,
    "same-day": 3,
    "next-day": 2.5,
}


@router.post("/calculate", response_model=PriorityResponse)
async def calculate_priority(request: PriorityRequest):
    """
    Calculate priority score for an order.

    The score considers:
    - Due date proximity (exponential decay)
    - Customer tier (platinum > gold > silver > bronze)
    - Order value (logarithmic scale)
    - Shipping method urgency
    """
    order = request.order

    priority_score = calculate_priority_score(order)

    return PriorityResponse(
        orderId=order.get("id", "unknown"),
        priorityScore=priority_score,
        breakdown={
            "dueDateScore": calculate_due_date_score(order.get("dueAt")),
            "customerTierScore": TIER_SCORES.get(order.get("customerTier", "bronze"), 1),
            "totalValueScore": calculate_value_score(order.get("totalValue")),
            "shippingScore": SHIPPING_SCORES.get(order.get("shippingMethod", "standard"), 1),
        },
        timestamp=datetime.utcnow().isoformat(),
    )


def calculate_priority_score(order: dict) -> int:
    """Calculate weighted priority score (0-100)."""
    due_date_score = calculate_due_date_score(order.get("dueAt"))
    customer_score = TIER_SCORES.get(order.get("customerTier", "bronze"), 1)
    value_score = calculate_value_score(order.get("totalValue"))
    shipping_score = SHIPPING_SCORES.get(order.get("shippingMethod", "standard"), 1)

    # Weighted score normalized to 0-100
    weighted_score = (
        due_date_score * WEIGHTS["DUE_DATE"]
        + (customer_score / 4) * 100 * WEIGHTS["CUSTOMER_TIER"]
        + (value_score / 100) * 100 * WEIGHTS["TOTAL_VALUE"]
        + (shipping_score / 3) * 100 * WEIGHTS["SHIPPING_METHOD"]
    )

    return min(100, max(0, int(weighted_score)))


def calculate_due_date_score(due_at: Optional[str]) -> int:
    """Calculate urgency score based on due date (exponential decay)."""
    if not due_at:
        return 0

    try:
        due = datetime.fromisoformat(due_at.replace("Z", "+00:00"))
    except:
        return 0

    now = datetime.utcnow()
    hours_until_due = (due - now).total_seconds() / 3600

    if hours_until_due < 0:
        return 100  # Overdue
    if hours_until_due < 2:
        return 90  # Due within 2 hours
    if hours_until_due < 8:
        return 70  # Due within 8 hours (same day)
    if hours_until_due < 24:
        return 50  # Due tomorrow
    if hours_until_due < 48:
        return 30  # Due within 2 days
    return 10  # Not urgent


def calculate_value_score(total_value: Optional[float]) -> int:
    """Calculate value score using logarithmic scale."""
    if not total_value:
        return 0

    if total_value < 50:
        return 20
    if total_value < 100:
        return 40
    if total_value < 250:
        return 60
    if total_value < 500:
        return 80
    return 100
