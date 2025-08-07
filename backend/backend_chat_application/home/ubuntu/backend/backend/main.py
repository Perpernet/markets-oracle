# /home/ubuntu/backend/main.py
import time
import json
from typing import List, Dict, Any, AsyncGenerator, Optional

from fastapi import FastAPI, HTTPException, Request, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from config.app_config import get_all_model_info_for_api, get_all_oracle_info_for_api
from models.model_interface import get_model_interface, BaseModelInterface
from oracles.oracle_interface import get_oracle_interface
from users.auth import get_current_user
from users.user_models import User, UserPreferences, DB_USER_PREFERENCES

app = FastAPI(
    title="AI Chat Backend",
    description="Backend for the AI Chat Application with model and oracle selection.",
    version="0.1.0"
)

# --- Pydantic Models (as defined in api_design_and_data_flow.md) ---
class Message(BaseModel):
    role: str
    content: str
    timestamp: Optional[float] = Field(default_factory=time.time)
    model_used: Optional[str] = None
    oracles_used: Optional[List[str]] = None
    token_info: Optional[Dict[str, Any]] = None

class ChatMessageRequest(BaseModel):
    session_id: Optional[str] = None
    messages: List[Message]
    selected_model_id: str
    enabled_oracle_ids: List[str] = []
    stream: Optional[bool] = False

class ModelInfo(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    category: Optional[str] = None
    input_price: Optional[float] = None
    output_price: Optional[float] = None
    tags: Optional[List[str]] = None

class OracleInfo(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None

# --- API Endpoints ---

@app.get("/api/v1/config/models", response_model=List[ModelInfo])
async def get_models_config():
    """Fetch the list of available AI models."""
    try:
        models = get_all_model_info_for_api()
        return models
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Could not load model configurations: {str(e)}")

@app.get("/api/v1/config/oracles", response_model=List[OracleInfo])
async def get_oracles_config():
    """Fetch the list of available oracles."""
    try:
        oracles = get_all_oracle_info_for_api()
        return oracles
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Could not load oracle configurations: {str(e)}")

async def stream_response_generator(chat_request: ChatMessageRequest, model_interface: BaseModelInterface) -> AsyncGenerator[str, None]:
    """Handles streaming responses from the model, including oracle interactions and status updates."""
    
    data = {"type": "status", "message": "Agent processing started."}
    yield f"data: {json.dumps(data)}\n\n"

    oracle_results = []
    if chat_request.enabled_oracle_ids:
        message = f"Processing with oracles: {', '.join(chat_request.enabled_oracle_ids)}."
        data = {"type": "status", "message": message}
        yield f"data: {json.dumps(data)}\n\n"
        
        for oracle_id in chat_request.enabled_oracle_ids:
            oracle_interface = get_oracle_interface(oracle_id)
            if oracle_interface:
                last_user_message = next((m.content for m in reversed(chat_request.messages) if m.role == "user"), "")
                message = f"Calling oracle: {oracle_interface.oracle_config.name} for query related to: \"{last_user_message[:30]}...\""
                data = {"type": "status", "message": message}
                yield f"data: {json.dumps(data)}\n\n"
                
                try:
                    oracle_result = await oracle_interface.execute(query=last_user_message)
                    oracle_results.append({
                        "oracle_id": oracle_id,
                        "oracle_name": oracle_interface.oracle_config.name,
                        "result": oracle_result
                    })
                    data = {
                        "type": "oracle_result", 
                        "oracle_id": oracle_id, 
                        "status": "success", 
                        "result_summary": f"Oracle {oracle_interface.oracle_config.name} returned data."
                    }
                    yield f"data: {json.dumps(data)}\n\n"
                except Exception as e:
                    error_msg = f"Error with oracle {oracle_id}: {str(e)}"
                    oracle_results.append({
                        "oracle_id": oracle_id,
                        "oracle_name": oracle_interface.oracle_config.name,
                        "error": error_msg
                    })
                    data = {"type": "error", "source": "oracle", "oracle_id": oracle_id, "message": error_msg}
                    yield f"data: {json.dumps(data)}\n\n"
            else:
                status_msg = f"Oracle {oracle_id} not found or configured."
                oracle_results.append({
                    "oracle_id": oracle_id,
                    "oracle_name": oracle_id,
                    "error": status_msg
                })
                data = {"type": "status", "message": status_msg}
                yield f"data: {json.dumps(data)}\n\n"
    else:
        data = {"type": "status", "message": "No oracles selected. Proceeding directly to model."}
        yield f"data: {json.dumps(data)}\n\n"

    augmented_messages = [msg.dict() for msg in chat_request.messages]
    # Inject all oracle results as system messages
    for oracle_result in oracle_results:
        if "result" in oracle_result:
            augmented_messages.append({
                "role": "system",
                "content": f"[Oracle: {oracle_result['oracle_name']}]\n{json.dumps(oracle_result['result'], indent=2)}"
            })
        elif "error" in oracle_result:
            augmented_messages.append({
                "role": "system",
                "content": f"[Oracle: {oracle_result['oracle_name']}]\nERROR: {oracle_result['error']}"
            })

    message = f"Contacting model: {model_interface.model_config.name}. Please wait..."
    data = {"type": "status", "message": message}
    yield f"data: {json.dumps(data)}\n\n"
    
    try:
        async for chunk in model_interface.generate_response(messages=augmented_messages, stream=True):
            yield f"data: {json.dumps(chunk)}\n\n"
    except Exception as e:
        error_data = {
            "type": "error", 
            "source": "model", 
            "model_id": model_interface.model_config.id, 
            "message": f"Error during model response generation: {str(e)}"
        }
        yield f"data: {json.dumps(error_data)}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n" 
        return 

@app.post("/api/v1/chat/message")
async def chat_message_handler(chat_request: ChatMessageRequest):
    model_interface = get_model_interface(chat_request.selected_model_id)
    if not model_interface:
        raise HTTPException(status_code=404, detail=f"Model ID {chat_request.selected_model_id} not found or not configured.")

    if chat_request.stream:
        return StreamingResponse(stream_response_generator(chat_request, model_interface), media_type="text/event-stream")
    else:
        full_response_content = ""
        final_metadata = {}
        async for chunk_str in stream_response_generator(chat_request, model_interface):
            if chunk_str.startswith("data: "):
                try:
                    data_part = json.loads(chunk_str[len("data: "):])
                    if data_part.get("type") == "token":
                        full_response_content += data_part.get("content", "")
                    elif data_part.get("type") == "metadata":
                        final_metadata = data_part
                    elif data_part.get("type") == "full_response": 
                        full_response_content = data_part.get("content", "")
                        final_metadata = {"model_used": data_part.get("model_used"), "token_info": data_part.get("token_info")}
                        break 
                    elif data_part.get("type") == "error":
                        print(f"Error occurred during non-streaming generation: {data_part.get('message')}")
                    elif data_part.get("type") == "done":
                        break
                except json.JSONDecodeError:
                    print(f"Warning: Could not decode JSON from stream: {chunk_str}")
                    pass 
        
        if not full_response_content and final_metadata.get("content"):
             full_response_content = final_metadata.pop("content")

        return Message(
            role="assistant",
            content=full_response_content,
            model_used=final_metadata.get("model_used", chat_request.selected_model_id),
            oracles_used=chat_request.enabled_oracle_ids if chat_request.enabled_oracle_ids else None,
            token_info=final_metadata.get("token_info")
        )

# --- User Preferences Endpoints ---
@app.get("/api/v1/user/preferences", response_model=UserPreferences)
async def get_user_preferences(current_user: User = Depends(get_current_user)):
    """Retrieve the current authenticated user's preferences."""
    user_prefs = DB_USER_PREFERENCES.get(current_user.user_id)
    if not user_prefs:
        # Return default preferences or raise 404 if no defaults are set
        # For now, let's create and return default if not found for simplicity
        default_prefs = UserPreferences(user_id=current_user.user_id)
        DB_USER_PREFERENCES[current_user.user_id] = default_prefs
        return default_prefs
        # raise HTTPException(status_code=404, detail="Preferences not found for user.")
    return user_prefs

@app.put("/api/v1/user/preferences", response_model=UserPreferences)
async def update_user_preferences(
    preferences: UserPreferences, 
    current_user: User = Depends(get_current_user)
):
    """Update/create the current authenticated user's preferences."""
    if preferences.user_id != current_user.user_id:
        # Ensure the preferences being set are for the authenticated user
        raise HTTPException(status_code=403, detail="Cannot set preferences for another user.")
    
    DB_USER_PREFERENCES[current_user.user_id] = preferences
    return preferences

# To run this app (save as main.py in backend directory, ensure other files are in ./config, ./models, ./oracles, ./users):
# cd to the directory containing the backend folder
# DEMO_API_KEY=your_chosen_api_key uvicorn backend.main:app --reload