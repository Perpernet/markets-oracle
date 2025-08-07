# 🚫 NO HARDCODING PRINCIPLE - ORAICLE AI CODERS PLAYGROUND

## Core Principle
**Oraicle is an AI coders playground - fully objective, zero assumptions, complete user control.**

## ❌ NEVER DO
- Hardcode domain detection (finance, weather, tourism, etc.)
- Hardcode priority rules (knowledge-base-first, oracles-required, etc.)
- Hardcode keyword lists or confidence thresholds
- Make assumptions about user intent or preferences
- Add predefined system prompts or examples
- Force specific data source selection
- Add hardcoded fallback logic

## ✅ ALWAYS DO
- Make everything user-configurable through settings
- Respect user's system prompts and preferences
- Allow complete customization of agent behavior
- Use user-provided restrictions and configurations
- Keep platform objective and flexible
- Let AI coders control their own agents

## Platform Purpose
**AI Coders Playground**: Testing custom AI agents with personal system prompts, oracle configurations, and data source preferences.

## Project Overview
**Oraicle**: AI coders playground for testing custom agents with personal system prompts, oracle configurations, and knowledge base integration.

## Service Modes
- **`raw-response`**: RAW Response mode - Direct model responses, no processing
- **`custom-agents`**: Platform AI Agents mode - Full platform with custom prompts
- **`oracle-only`**: Oracle Only mode - Only oracle data, no model responses

## Helpful Infrastructure We Provide (✅ GOOD)
### User Control Features
- **System Prompt Customization**: Users define their own system prompts
- **Service Mode Selection**: Users choose RAW, Platform AI Agents, or Oracle Only
- **Oracle Service Selection**: Manual selection of weather, web search, stock data
- **Location Restrictions**: Weather oracle location restriction boxes
- **Website Restrictions**: Web search site restriction boxes
- **Knowledge Base Upload**: Document upload and LlamaIndex integration
- **Temperature Control**: User-configurable response creativity
- **Model Selection**: Choose from available AI models
- **Knowledge Base vs Oracles Priority**: User-configurable preference for data source priority (PLANNED)

### Backend Infrastructure
- **RAG System**: LlamaIndex + document storage for knowledge base
- **Oracle APIs**: Weather, Web Search, Stock Data integrations
- **Document Processing**: Advanced document parsing and chunking
- **Persistent Storage**: JSON-based document storage (future: ChromaDB)
- **Restriction Enforcement**: Strict location/website restriction logic

## Mode-Specific Guidelines
### RAW Response Mode
- **Purpose**: Direct model access for experienced coders
- **Features**: Raw AI responses + raw oracle data
- **User Control**: Manual oracle selection, no automatic detection
- **No Hardcoding**: Zero assumptions about user intent

### Platform AI Agents Mode
- **Purpose**: Full platform service with custom prompts
- **Features**: Custom system prompts, automatic oracle detection, RAG integration
- **User Control**: Complete customization through UI settings
- **Planned Features**: Knowledge Base vs Oracles priority filter (industry standard)
- **No Hardcoding**: All decisions based on user configurations

### Oracle Only Mode
- **Purpose**: Pure oracle data without AI model responses
- **Features**: Direct oracle API access with restrictions
- **User Control**: Oracle selection and restriction settings
- **No Hardcoding**: Strict enforcement of user restrictions

## Before Any Code Changes
1. Read this file
2. Ensure changes are user-configurable, not hardcoded
3. Respect user control principle
4. Maintain platform objectivity 