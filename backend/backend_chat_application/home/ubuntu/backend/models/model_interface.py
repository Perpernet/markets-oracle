# /home/ubuntu/backend/models/model_interface.py
import os
import time
import asyncio
from typing import List, Dict, Any, Optional, AsyncGenerator

# Change from relative to absolute imports
from config.app_config import get_oracle_config

# In a real scenario, you would import libraries like openai, anthropic, etc.
# from openai import OpenAI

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
            # For non-streaming, still use yield but with a full response
            yield {"type": "full_response", "content": "This is a test response.", "model_used": self.model_id}

    def get_token_info(self, input_text: str, output_text: str) -> Dict[str, Any]:
        """Estimates token usage. This is a placeholder."""
        # Basic estimation: 1 word ~ 1.33 tokens. This is highly approximate.
        input_tokens = len(input_text.split()) * 4 // 3
        output_tokens = len(output_text.split()) * 4 // 3
        return {
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
            "total_tokens": input_tokens + output_tokens,
            "input_cost": (input_tokens / 1_000_000) * (self.model_config.input_price if self.model_config.input_price else 0.0),
            "output_cost": (output_tokens / 1_000_000) * (self.model_config.output_price if self.model_config.output_price else 0.0),
            "total_cost": ((input_tokens / 1_000_000) * (self.model_config.input_price if self.model_config.input_price else 0.0)) + \
                          ((output_tokens / 1_000_000) * (self.model_config.output_price if self.model_config.output_price else 0.0))
        }

class DummyChatModelFast(BaseModelInterface):
    def __init__(self, model_id: str = "dummy-chat-model-fast"):
        super().__init__(model_id)

    async def generate_response(self, messages: List[Dict[str, str]], stream: bool = False) -> AsyncGenerator[Dict[str, Any], None]:
        last_user_message = ""
        for msg in reversed(messages):
            if msg.get("role") == "user":
                last_user_message = msg.get("content", "").lower()
                break
        
        response_content = f"Fast dummy response to: 	{last_user_message}	"
        if "hello" in last_user_message:
            response_content = "Hi there! I am the fast dummy model."
        elif "help" in last_user_message:
            response_content = "Sure, I can pretend to help with that quickly!"

        if stream:
            for char in response_content:
                yield {"type": "token", "content": char}
                await asyncio.sleep(0.01) # Simulate streaming delay
            yield {"type": "metadata", "model_used": self.model_config.id, "token_info": self.get_token_info(last_user_message, response_content)}
            yield {"type": "done"}
        else:
            yield {"type": "full_response", "content": response_content, "model_used": self.model_config.id, "token_info": self.get_token_info(last_user_message, response_content)}

class DummyChatModelCreative(BaseModelInterface):
    def __init__(self, model_id: str = "dummy-chat-model-creative"):
        super().__init__(model_id)

    async def generate_response(self, messages: List[Dict[str, str]], stream: bool = False) -> AsyncGenerator[Dict[str, Any], None]:
        last_user_message = ""
        for msg in reversed(messages):
            if msg.get("role") == "user":
                last_user_message = msg.get("content", "").lower()
                break

        response_content = f"A very creative and elaborate dummy response to your query about: 	{last_user_message}	. I shall ponder this with great artistic flair!"
        if "story" in last_user_message:
            response_content = "Once upon a time, in a land of dummy code, lived a creative model..."
        elif "poem" in last_user_message:
            response_content = "Roses are red, violets are blue, I am a dummy, and so are you (in this context)!"

        if stream:
            words = response_content.split(" ")
            for i, word in enumerate(words):
                yield {"type": "token", "content": word + (" " if i < len(words) -1 else "")}
                await asyncio.sleep(0.1) # Slower streaming for "creativity"
            yield {"type": "metadata", "model_used": self.model_config.id, "token_info": self.get_token_info(last_user_message, response_content)}
            yield {"type": "done"}
        else:
            yield {"type": "full_response", "content": response_content, "model_used": self.model_config.id, "token_info": self.get_token_info(last_user_message, response_content)}

# Model factory
MODEL_PROVIDERS = {
    "dummy-chat-model-fast": DummyChatModelFast,
    "dummy-chat-model-creative": DummyChatModelCreative,
    # Add real model providers here, e.g.:
    # "openai-gpt-4o": OpenAIChatModel, 
}

def get_model_interface(model_id):
    """Get model interface for a specific model."""
    return BaseModelInterface(model_id)

