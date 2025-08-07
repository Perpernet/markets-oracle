# models/model_interface.py
import os
import time
import asyncio
from typing import List, Dict, Any, Optional, AsyncGenerator

# Use absolute imports
from config.app_config import get_oracle_config

class BaseModelInterface:
    """Base class for model interfaces."""
    def __init__(self, model_id):
        self.model_id = model_id
        # Create a simple config object
        class Config:
            def __init__(self, id, name):
                self.id = id
                self.name = name
        
        self.model_config = Config(model_id, f"Model {model_id}")
    
    async def generate_response(self, messages, stream=False):
        """Generate response from model."""
        if stream:
            # Yield some example chunks
            yield {"type": "token", "content": "This"}
            yield {"type": "token", "content": " is"}
            yield {"type": "token", "content": " a"}
            yield {"type": "token", "content": " test"}
            yield {"type": "token", "content": " response."}
            yield {"type": "done"}
        else:
            yield {"type": "full_response", "content": "This is a test response.", "model_used": self.model_id}

    def get_token_info(self, input_text, output_text):
        """Estimates token usage."""
        return {
            "input_tokens": 100,
            "output_tokens": 200,
            "total_tokens": 300
        }

class DummyChatModelFast(BaseModelInterface):
    pass

class DummyChatModelCreative(BaseModelInterface):
    pass

# Model factory
MODEL_PROVIDERS = {
    "dummy-chat-model-fast": DummyChatModelFast,
    "dummy-chat-model-creative": DummyChatModelCreative,
}

def get_model_interface(model_id):
    """Get model interface for a specific model."""
    return BaseModelInterface(model_id)
