# AI Chat Application Backend - README

## 1. Overview

This backend is designed for the AI Chat Application, providing a FastAPI-based server that supports dynamic model selection, oracle integration, streaming responses, and user preference management. It is built to be modular and extensible, allowing for the integration of various Large Language Models (LLMs) and external tools (oracles).

## 2. Project Structure

```
backend/
├── main.py                 # FastAPI application, API endpoints
├── config/
│   └── app_config.py       # Model and Oracle configurations
├── models/
│   └── model_interface.py  # Base and dummy model interaction logic
├── oracles/
│   └── oracle_interface.py # Base and dummy oracle interaction logic
└── users/
    ├── auth.py             # Authentication logic (API key based for demo)
    └── user_models.py      # Pydantic models for User and UserPreferences
```

## 3. Setup and Installation

### Prerequisites

*   Python 3.9+ (FastAPI and Pydantic type hinting benefits from newer Python versions)
*   `pip` for package installation

### Dependencies

Install the required Python packages. Create a `requirements.txt` file in the `backend` directory with the following content:

```txt
fastapi
uvicorn[standard]
pydantic
python-dotenv # Optional, for managing .env files if you choose to use them
```

Then run:
```bash
pip install -r requirements.txt
```
*(As an AI, I cannot create `requirements.txt` directly in the `backend` folder, but this is the recommended content.)*

### Environment Variables

For the demo authentication to work, you need to set an API key. The application looks for `DEMO_API_KEY`.

*   **`DEMO_API_KEY`**: The API key for the test user (`testuser`). If not set, it defaults to `test_api_key_123`.
    You can set this in your shell before running the application:
    ```bash
    export DEMO_API_KEY="your_super_secret_api_key"
    ```

For real model and oracle integrations, you would add environment variables for their respective API keys as defined in `backend/config/app_config.py` (e.g., `OPENAI_API_KEY`, `SEARCH_API_KEY`).

## 4. Running the Application

Navigate to the directory *containing* the `backend` folder (e.g., `/home/ubuntu/`). Then run the FastAPI application using Uvicorn:

```bash
uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
```

*   `--reload`: Enables auto-reloading when code changes (useful for development).
*   `--host 0.0.0.0`: Makes the server accessible from outside the container/machine.
*   `--port 8000`: Specifies the port to run on.

Once running, the API documentation (Swagger UI) will be available at `http://localhost:8000/docs` and ReDoc at `http://localhost:8000/redoc`.

## 5. API Endpoints

A summary of the API endpoints. For detailed request/response schemas, please refer to `api_design_and_data_flow.md` and the Swagger UI.

*   **Configuration:**
    *   `GET /api/v1/config/models`: Retrieves a list of available AI models.
    *   `GET /api/v1/config/oracles`: Retrieves a list of available oracles.
*   **Chat Interaction:**
    *   `POST /api/v1/chat/message`: Sends a chat message and receives a response. Supports streaming via Server-Sent Events (SSE). Requires `X-API-KEY` header for authentication if user preference endpoints are to be used by the same client, though this endpoint itself is not explicitly protected in the current demo code.
*   **User Preferences (Requires Authentication):**
    *   `GET /api/v1/user/preferences`: Retrieves preferences for the authenticated user. Requires `X-API-KEY` header.
    *   `PUT /api/v1/user/preferences`: Updates preferences for the authenticated user. Requires `X-API-KEY` header.

### Authentication

Authentication is handled via an API key passed in the `X-API-KEY` header. For the demo:
*   **User ID:** `testuser`
*   **API Key:** Value of `DEMO_API_KEY` environment variable (defaults to `test_api_key_123`).

## 6. Extending the Backend

### Adding New Models

1.  **Configure:** Add a new `ModelConfig` entry in `backend/config/app_config.py` within the `AVAILABLE_MODELS` list. Specify its ID, name, description, pricing, API endpoint (if applicable), and the environment variable name for its API key.
2.  **Implement Interface:** Create a new class inheriting from `BaseModelInterface` in `backend/models/model_interface.py`. Implement the `generate_response` method to interact with the model's API.
3.  **Register:** Add your new model class to the `MODEL_PROVIDERS` dictionary in `backend/models/model_interface.py`.

### Adding New Oracles

1.  **Configure:** Add a new `OracleConfig` entry in `backend/config/app_config.py` within the `AVAILABLE_ORACLES` list.
2.  **Implement Interface:** Create a new class inheriting from `BaseOracleInterface` in `backend/oracles/oracle_interface.py`. Implement the `execute` method.
3.  **Register:** Add your new oracle class to the `ORACLE_PROVIDERS` dictionary in `backend/oracles/oracle_interface.py`.

## 7. Testing (Conceptual)

While automated tests are not part of this initial build, manual testing can be performed using tools like `curl`, Postman, or directly via the Swagger UI (`/docs`) once the server is running.

**Key areas to test:**

*   **Configuration Endpoints:** Ensure `/config/models` and `/config/oracles` return the expected data.
*   **Chat Endpoint (Non-Streaming):**
    *   Send a message with a selected dummy model.
    *   Verify the response content and metadata (model_used, token_info).
    *   Test with enabled dummy oracles and check if their simulated results influence the interaction (e.g., appear in the system message to the model).
*   **Chat Endpoint (Streaming):**
    *   Send a message with `"stream": true`.
    *   Verify that Server-Sent Events are received, including status updates, token chunks, oracle results, and the final metadata/done event.
*   **User Preferences Endpoints:**
    *   Attempt to access without `X-API-KEY` (should fail with 401/403).
    *   Use the demo API key to `GET` preferences (should return defaults if none set).
    *   `PUT` new preferences and then `GET` again to verify they were saved (in the in-memory demo store).
*   **Error Handling:**
    *   Test with invalid model IDs or oracle IDs.
    *   Test authentication with an invalid API key.

## 8. Further Development Considerations

*   **Database Integration:** Replace in-memory stores (`DB_USERS`, `DB_USER_PREFERENCES`) with a persistent database (e.g., PostgreSQL, MongoDB) for users and preferences.
*   **Robust Authentication:** Implement a more secure authentication system (e.g., OAuth2 with JWTs) instead of static API keys for production.
*   **Advanced Agent Logic:** Enhance the `stream_response_generator` in `main.py` to support more complex agent behaviors, such as multi-step reasoning, dynamic tool selection by the LLM, and conversational memory management.
*   **Asynchronous Oracle/Model Calls:** Ensure all I/O-bound operations (calls to external model/oracle APIs) are truly asynchronous to prevent blocking.
*   **Error Handling:** Implement more granular error handling and logging throughout the application.
*   **Security Hardening:** Address potential security vulnerabilities (e.g., input validation beyond Pydantic, rate limiting, protection against prompt injection if applicable).
*   **Scalability:** Design for scalability (e.g., stateless services where possible, consider message queues for background tasks).
*   **Automated Testing:** Implement unit and integration tests.

This README provides a starting point for understanding, running, and extending the backend.
