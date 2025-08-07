# /home/ubuntu/backend/oracles/oracle_interface.py
import os
import asyncio
from typing import Dict, Any, Optional, List
from config.app_config import OracleConfig, get_oracle_config

class BaseOracleInterface:
    """Base class for all oracle interfaces."""
    def __init__(self, oracle_id: str):
        self.oracle_id = oracle_id
        self.oracle_config = get_oracle_config(oracle_id)
        if not self.oracle_config:
            raise ValueError(f"Configuration for oracle ID {oracle_id} not found.")
        self.api_key = None
        if self.oracle_config.api_key_env_var:
            self.api_key = os.getenv(self.oracle_config.api_key_env_var)
            # In a real app, you might raise an error if the key is missing and required

    async def execute(self, query: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Executes the oracle's function and returns the result."""
        return {
            "result": f"Example result for query: {query[:30]}...",
            "oracle_id": self.oracle_id
        }

class DummyWebSearchOracle(BaseOracleInterface):
    def __init__(self, oracle_id: str = "dummy_web_search"):
        super().__init__(oracle_id)

    async def execute(self, query: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        await asyncio.sleep(0.5) # Simulate network delay
        return {
            "oracle_id": self.oracle_config.id,
            "query": query,
            "results": [
                {"title": f"Dummy Search Result 1 for 	{query}	", "snippet": "This is a simulated search result.", "url": "http://example.com/dummy1"},
                {"title": f"Dummy Search Result 2 for 	{query}	", "snippet": "Another fabricated piece of information.", "url": "http://example.com/dummy2"}
            ],
            "status": "success"
        }

class DummyCalculatorOracle(BaseOracleInterface):
    def __init__(self, oracle_id: str = "dummy_calculator"):
        super().__init__(oracle_id)

    async def execute(self, query: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        # Expects query in a simple format like "2 + 2" or params = {"expression": "5 * 3"}
        expression = query
        if params and "expression" in params:
            expression = params["expression"]
        
        result = None
        error_message = None
        try:
            # Extremely simple and unsafe eval for dummy purposes. DO NOT USE IN PRODUCTION.
            # A real calculator would use a proper math expression parser.
            result = eval(expression, {"__builtins__": {}}, {})
        except Exception as e:
            error_message = str(e)

        await asyncio.sleep(0.1) # Simulate computation delay
        if error_message:
            return {
                "oracle_id": self.oracle_config.id,
                "expression": expression,
                "error": error_message,
                "status": "error"
            }
        else:
            return {
                "oracle_id": self.oracle_config.id,
                "expression": expression,
                "result": result,
                "status": "success"
            }

# Oracle factory
ORACLE_PROVIDERS = {
    "dummy_web_search": DummyWebSearchOracle,
    "dummy_calculator": DummyCalculatorOracle,
    # Add real oracle providers here, e.g.:
    # "real_web_search": RealWebSearchOracle,
}

def get_oracle_interface(oracle_id: str) -> Optional[BaseOracleInterface]:
    """Get oracle interface for a specific oracle."""
    return BaseOracleInterface(oracle_id)

