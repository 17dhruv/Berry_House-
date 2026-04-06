"""
Entity Extraction Module for AI Agent

Extracts relevant entities from natural language messages.
"""
import re
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta


class EntityExtractor:
    """Extract entities from natural language messages."""

    # SKU patterns
    SKU_PATTERNS = [
        r'SKU[-\s]?(\d+)',  # SKU-123 or SKU 123
        r'SKU[-\s]?([A-Z]-\d+)',  # SKU-A-123
        r'item\s+(\w+(?:\s+\w+)?)',  # "item wireless mouse"
    ]

    # Quantity patterns
    QUANTITY_PATTERNS = [
        r'(\d+)\s+units?',
        r'(\d+)\s+(?:items?|pieces?|pcs)',
        r'(\d+)\s+(?:of|x)',
        r'only\s+(\d+)',
        r'just\s+(\d+)',
        r'(\d+)\s+left',
    ]

    # Date/time patterns
    DATE_PATTERNS = [
        r'(\d+)\s+days?',
        r'tomorrow',
        r'today',
        r'in\s+(\d+)\s+hours?',
        r'next\s+week',
    ]

    @staticmethod
    def extract_sku(message: str) -> Optional[str]:
        """Extract SKU from message."""
        message_upper = message.upper()

        for pattern in EntityExtractor.SKU_PATTERNS:
            match = re.search(pattern, message_upper, re.IGNORECASE)
            if match:
                if 'SKU' in match.group(0).upper():
                    # Handle SKU-123 format
                    sku_num = match.group(1)
                    return f"SKU-{sku_num}"
                return match.group(0)

        return None

    @staticmethod
    def extract_quantity(message: str) -> Optional[int]:
        """Extract quantity from message."""
        for pattern in EntityExtractor.QUANTITY_PATTERNS:
            match = re.search(pattern, message, re.IGNORECASE)
            if match:
                return int(match.group(1))
        return None

    @staticmethod
    def extract_date_intent(message: str) -> Optional[Dict[str, Any]]:
        """Extract date/time intent from message."""
        message_lower = message.lower()

        if 'tomorrow' in message_lower:
            return {'type': 'relative', 'value': 1, 'unit': 'day'}
        if 'today' in message_lower:
            return {'type': 'relative', 'value': 0, 'unit': 'day'}
        if 'next week' in message_lower:
            return {'type': 'relative', 'value': 7, 'unit': 'day'}

        # Match "X days" patterns
        match = re.search(r'(\d+)\s+days?', message_lower)
        if match:
            return {'type': 'relative', 'value': int(match.group(1)), 'unit': 'day'}

        match = re.search(r'in\s+(\d+)\s+hours?', message_lower)
        if match:
            return {'type': 'relative', 'value': int(match.group(1)), 'unit': 'hour'}

        return None

    @staticmethod
    def extract_entities(message: str) -> Dict[str, Any]:
        """Extract all entities from message."""
        # First try to extract explicit SKU pattern
        sku = EntityExtractor.extract_sku(message)

        # If no explicit SKU, try to extract product name
        if not sku:
            sku = EntityExtractor.extract_product_name(message)

        return {
            'sku': sku,
            'quantity': EntityExtractor.extract_quantity(message),
            'date_intent': EntityExtractor.extract_date_intent(message),
            'product_name': EntityExtractor.extract_product_name(message),
        }

    @staticmethod
    def extract_product_name(message: str) -> Optional[str]:
        """Extract product name from message."""
        # Common product names in inventory - with variations
        products = {
            'wireless mouse': 'SKU-001',
            'mouse': 'SKU-001',
            'wireless': 'SKU-001',
            'mechanical keyboard': 'SKU-002',
            'keyboard': 'SKU-002',
            'keyboards': 'SKU-002',
            'usb-c hub': 'SKU-003',
            'usb hub': 'SKU-003',
            'hub': 'SKU-003',
            'monitor stand': 'SKU-004',
            'stand': 'SKU-004',
            'webcam': 'SKU-005',
            'hd webcam': 'SKU-005',
            'camera': 'SKU-005',
        }

        message_lower = message.lower()
        # Sort by length (longest first) to match more specific terms first
        product_names_sorted = sorted(products.keys(), key=len, reverse=True)
        for product_name in product_names_sorted:
            if product_name in message_lower:
                return products[product_name]

        return None
