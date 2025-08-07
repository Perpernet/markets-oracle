# /home/ubuntu/backend/users/auth.py
import os
import secrets
from typing import Optional
from fastapi import HTTPException, Security
from fastapi.security.api_key import APIKeyHeader

from .user_models import DB_USERS, User

# In a real application, use a more secure way to manage API keys and users, e.g., a database.
# This is a very simplified example.
API_KEY_NAME = "X-API-KEY"
API_KEY_HEADER = APIKeyHeader(name=API_KEY_NAME, auto_error=True)

# Dummy user and API key for demonstration
# In a real app, this would be securely stored and managed.
DEMO_USER_ID = "testuser"
DEMO_API_KEY = os.getenv("DEMO_API_KEY", "test_api_key_123") # Allow override via env var

if DEMO_USER_ID not in DB_USERS:
    DB_USERS[DEMO_USER_ID] = User(user_id=DEMO_USER_ID, hashed_api_key=DEMO_API_KEY) # Storing plain for demo, hash in real app

def get_user_by_api_key(api_key: str) -> Optional[User]:
    """Retrieves a user by their API key."""
    # This is a naive lookup. In a real system, you would query a database for a hashed API key.
    for user in DB_USERS.values():
        # IMPORTANT: In a real app, compare hashed API keys, not plain text.
        if user.hashed_api_key == api_key: # For this demo, we are storing it plain in DB_USERS
            return user
    return None

async def get_current_user(api_key: str = Security(API_KEY_HEADER)) -> User:
    """Dependency to get the current authenticated user via API key."""
    user = get_user_by_api_key(api_key)
    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid API Key or User not found",
        )
    return user

def generate_api_key():
    """Generates a secure random API key."""
    return secrets.token_urlsafe(32)

# Example: How you might add a new user with an API key (not exposed as an endpoint here for simplicity)
# def create_user_with_api_key(user_id: str) -> str:
#     if user_id in DB_USERS:
#         raise ValueError("User already exists")
#     new_api_key = generate_api_key()
#     # In a real app, hash the new_api_key before storing
#     DB_USERS[user_id] = User(user_id=user_id, hashed_api_key=new_api_key) 
#     print(f"User {user_id} created with API key: {new_api_key}") # Log for demo, don't do this in prod
#     return new_api_key


