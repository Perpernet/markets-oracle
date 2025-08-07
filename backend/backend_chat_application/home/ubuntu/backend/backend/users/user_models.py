# /home/ubuntu/backend/users/user_models.py
from typing import List, Optional, Dict
from pydantic import BaseModel, Field

class User(BaseModel):
    user_id: str = Field(..., description="Unique identifier for the user, e.g., username or email")
    hashed_api_key: Optional[str] = None # In a real system, store hashed API keys or use JWT
    # Add other user details if needed, e.g., email, registration_date

class UserPreferences(BaseModel):
    user_id: str
    default_model_id: Optional[str] = None
    preferred_oracle_ids: Optional[List[str]] = []
    # other preferences can be added here
    # e.g., theme: Optional[str] = "light"

# This is a simplified in-memory/file-based store for demo purposes.
# In a production system, use a proper database (e.g., PostgreSQL, MongoDB).
DB_USERS: Dict[str, User] = {}
DB_USER_PREFERENCES: Dict[str, UserPreferences] = {}

