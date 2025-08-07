# /home/ubuntu/backend/config/app_config.py

from typing import List, Dict, Optional, Any
from pydantic import BaseModel

class ModelConfig(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    category: Optional[str] = None
    input_price: Optional[float] = 0.0 # Cost per million tokens
    output_price: Optional[float] = 0.0 # Cost per million tokens
    tags: Optional[List[str]] = []
    # Add model-specific parameters, e.g., API endpoint, key name in env
    api_endpoint: Optional[str] = None 
    api_key_env_var: Optional[str] = None

class OracleConfig(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    # Add oracle-specific parameters
    api_endpoint: Optional[str] = None
    api_key_env_var: Optional[str] = None

AVAILABLE_MODELS: List[ModelConfig] = [
    ModelConfig(
        id="dummy-chat-model-fast",
        name="Dummy Chat Model (Fast)",
        description="A fast dummy model for testing that returns predefined responses.",
        category="Dummy",
        input_price=0.0,
        output_price=0.0,
        tags=["testing", "fast"],
    ),
    ModelConfig(
        id="dummy-chat-model-creative",
        name="Dummy Chat Model (Creative)",
        description="A dummy model that pretends to be creative.",
        category="Dummy",
        input_price=0.01,
        output_price=0.02,
        tags=["testing", "creative"],
    )
    # Add actual model configurations here later
    # Example for a hypothetical OpenAI model:
    # ModelConfig(
    #     id="openai-gpt-4o",
    #     name="OpenAI GPT-4o",
    #     description="OpenAI's latest model.",
    #     category="OpenAI",
    #     input_price=5.00,
    #     output_price=15.00,
    #     tags=["premium", "multimodal"],
    #     api_endpoint="https://api.openai.com/v1/chat/completions",
    #     api_key_env_var="OPENAI_API_KEY"
    # )
]

AVAILABLE_ORACLES: List[OracleConfig] = [
    OracleConfig(
        id="dummy_web_search",
        name="Dummy Web Search",
        description="Simulates a web search and returns a fixed result.",
        icon="search"
    ),
    OracleConfig(
        id="dummy_calculator",
        name="Dummy Calculator",
        description="Simulates a calculator for basic arithmetic.",
        icon="calculator" # Assuming a calculator icon exists
    )
    # Add actual oracle configurations here later
    # Example for a hypothetical search API:
    # OracleConfig(
    #     id="real_web_search",
    #     name="Real Web Search",
    #     description="Accesses a real web search API.",
    #     icon="search",
    #     api_endpoint="https://api.searchprovider.com/v1/search",
    #     api_key_env_var="SEARCH_API_KEY"
    # )
]

def get_model_config(model_id: str) -> Optional[ModelConfig]:
    for model in AVAILABLE_MODELS:
        if model.id == model_id:
            return model
    return None

def get_oracle_config(oracle_id: str) -> Optional[OracleConfig]:
    for oracle in AVAILABLE_ORACLES:
        if oracle.id == oracle_id:
            return oracle
    return None

# For API endpoint /api/v1/config/models
def get_all_model_info_for_api() -> List[Dict[str, Any]]:
    return [
        {
            "id": model.id,
            "name": model.name,
            "description": model.description,
            "category": model.category,
            "input_price": model.input_price,
            "output_price": model.output_price,
            "tags": model.tags
        }
        for model in AVAILABLE_MODELS
    ]

# For API endpoint /api/v1/config/oracles
def get_all_oracle_info_for_api() -> List[Dict[str, Any]]:
    return [
        {
            "id": oracle.id,
            "name": oracle.name,
            "description": oracle.description,
            "icon": oracle.icon
        }
        for oracle in AVAILABLE_ORACLES
    ]


