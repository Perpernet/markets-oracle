# /home/ubuntu/backend/users/user_models.py
from typing import List, Optional, Dict
from pydantic import BaseModel, Field

class User(BaseModel):
    user_id: str = Field(..., description="Unique identifier for the user, e.g., username or email")
    hashed_api_key: Optional[str] = None

class UserPreferences(BaseModel):
    user_id: str
    preferred_oracle_ids: Optional[List[str]] = []

# In-memory storage
DB_USERS: Dict[str, User] = {}
DB_USER_PREFERENCES: Dict[str, UserPreferences] = {}

