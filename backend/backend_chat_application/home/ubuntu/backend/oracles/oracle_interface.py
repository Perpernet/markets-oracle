# /home/ubuntu/backend/oracles/oracle_interface.py
import os
import asyncio
from typing import Dict, Any, Optional, List

# Change from relative to absolute imports
from config.app_config import get_oracle_config

class BaseOracleInterface:
    """Base class for all oracle interfaces."""
    def __init__(self, oracle_id: str):
        self.oracle_id = oracle_id
        self.oracle_config = get_oracle_config(oracle_id)
        if not self.oracle_config:
            raise ValueError(f"Configuration for oracle ID {oracle_id} not found.")
        self.api_key = None
        # Simplified for testing

    async def execute(self, query: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Executes the oracle's function and returns the result."""
        return {
            "result": f"Example result for query: {query[:30]}...",
            "oracle_id": self.oracle_id
        }

# Simplify by removing complex functionality
class DummyWebSearchOracle(BaseOracleInterface):
    pass

class DummyCalculatorOracle(BaseOracleInterface):
    pass

# Oracle factory
ORACLE_PROVIDERS = {
    "dummy_web_search": DummyWebSearchOracle,
    "dummy_calculator": DummyCalculatorOracle,
}

def get_oracle_interface(oracle_id: str) -> Optional[BaseOracleInterface]:
    """Get oracle interface for a specific oracle."""
    return BaseOracleInterface(oracle_id)

