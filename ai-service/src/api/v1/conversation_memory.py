"""
Conversation Memory Module for AI Agent

Tracks conversation history and maintains context.
"""
from typing import Dict, Any, List, Optional
from datetime import datetime
from collections import defaultdict


class ConversationMemory:
    """Manages conversation context and history for each user session."""

    def __init__(self):
        # Store conversations by user ID
        self.conversations: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
        # Store context by user ID (last topic, entities mentioned, etc.)
        self.context: Dict[str, Dict[str, Any]] = defaultdict(dict)
        # Max messages to keep per conversation
        self.max_history = 50

    def add_message(self, user_id: str, role: str, content: str, intent: str = None, data: Any = None):
        """Add a message to conversation history."""
        self.conversations[user_id].append({
            'role': role,
            'content': content,
            'intent': intent,
            'data': data,
            'timestamp': datetime.utcnow().isoformat(),
        })

        # Trim history if too long
        if len(self.conversations[user_id]) > self.max_history:
            self.conversations[user_id] = self.conversations[user_id][-self.max_history:]

    def get_conversation(self, user_id: str, limit: int = 10) -> List[Dict[str, Any]]:
        """Get recent conversation history."""
        return self.conversations[user_id][-limit:]

    def update_context(self, user_id: str, key: str, value: Any):
        """Update context for a user."""
        self.context[user_id][key] = value
        self.context[user_id]['last_updated'] = datetime.utcnow().isoformat()

    def get_context(self, user_id: str, key: str = None) -> Any:
        """Get context value for a user."""
        if key:
            return self.context[user_id].get(key)
        return self.context[user_id]

    def get_last_topic(self, user_id: str) -> Optional[str]:
        """Get the last topic discussed."""
        messages = self.conversations[user_id]
        for msg in reversed(messages):
            if msg.get('role') == 'assistant':
                return msg.get('intent')
        return None

    def get_last_entity(self, user_id: str, entity_type: str) -> Optional[Any]:
        """Get the last mentioned entity of a specific type."""
        context = self.context[user_id]
        return context.get(f'last_{entity_type}')

    def clear_conversation(self, user_id: str):
        """Clear conversation history for a user."""
        self.conversations[user_id] = []
        self.context[user_id] = {}


# Global conversation memory instance
conversation_memory = ConversationMemory()
