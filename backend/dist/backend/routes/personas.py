import logging
from typing import List, Optional, Dict
from fastapi import APIRouter, HTTPException, Query, status
from pydantic import BaseModel, Field
from backend.agents.registry import persona_registry
from backend.agents.persona import PersonaAgent
from backend.routes.analyze import UserProfile
from backend.cache import cache
from backend.gen.config import LLMConfig, ANALYSIS_CACHE_DIR
from openai import OpenAI
from json_repair import repair_json
import json

# Configure logging
logger = logging.getLogger(__name__)

router = APIRouter(tags=["personas"])

# --- Models ---

class PersonaSummary(BaseModel):
    name: str
    age: int
    archetype: str
    occupation: str
    sexuality: str
    nationality: str

class PersonaFull(BaseModel):
    name: str
    age: int
    gender: str
    sexuality: str
    archetype: str
    occupation: str
    nationality: str
    hobbies: List[str]
    behaviour: str
    personality_traits: List[str]
    communication_style: str
    relationship_goals: str
    background: str

class ArchetypeInsight(BaseModel):
    archetype: str
    pros: List[str] = Field(default_factory=list, max_length=2)
    cons: List[str] = Field(default_factory=list, max_length=2)

class InsightsResult(BaseModel):
    insights: List[ArchetypeInsight]

class ChatMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$", description="Role of the message author")
    content: str = Field(..., min_length=1)

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    history: List[ChatMessage] = Field(default_factory=list)

class ChatResponse(BaseModel):
    persona: str
    reply: str

# --- Constants ---

CANONICAL_ARCHETYPES = [
    "intellectual", "creative", "adventurer", "careerist",
    "nurturer", "rebel", "social_butterfly", "homebody",
    "athlete", "spiritualist", "free_spirit", "traditionalist"
]

INSIGHTS_SYSTEM_PROMPT = f"""You are a dating psychology expert. 
Analyze the provided male user profile and generate compatibility insights for exactly 12 female archetypes.

For each archetype, provide:
- pros: Up to 2 strings of what naturally appeals to this type.
- cons: Up to 2 strings of what needs improvement or might clash with this type.

Archetypes to cover: {', '.join(CANONICAL_ARCHETYPES)}.

Return a JSON object with an 'insights' key containing a list of objects with 'archetype', 'pros', and 'cons'.
"""

# --- Endpoints ---

@router.get("/personas", response_model=List[PersonaSummary])
async def get_personas(archetype: Optional[str] = Query(None)):
    """
    Returns a list of all 108 :Persona: summary objects.
    """
    try:
        all_personas = persona_registry.personas
        
        if not all_personas:
            logger.warning("Persona registry is empty when calling get_personas.")
            return []

        if archetype:
            results = [p for p in all_personas if p.get("archetype") == archetype]
        else:
            results = all_personas

        summaries = []
        for p in results:
            summaries.append(PersonaSummary(
                name=p.get("name", "Unknown"),
                age=p.get("age", 0),
                archetype=p.get("archetype", "Unknown"),
                occupation=p.get("occupation", "Unknown"),
                sexuality=p.get("sexuality", "Unknown"),
                nationality=p.get("nationality", "Unknown")
            ))

        return summaries

    except Exception as e:
        logger.error(f"Error retrieving personas: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal error retrieving persona list: {str(e)}"
        )

@router.get("/personas/random", response_model=PersonaFull)
async def get_random_persona(archetype: Optional[str] = Query(None)):
    """
    Returns one random :Persona: with full data.
    """
    persona = persona_registry.get_random(archetype)
    
    if not persona:
        msg = f"No persona found for archetype '{archetype}'." if archetype else "No personas available in registry."
        logger.error(f"Random persona lookup failed: {msg}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=msg
        )
    
    try:
        return PersonaFull(**persona)
    except Exception as e:
        logger.error(f"Failed to map persona data to PersonaFull model. Error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Persona data corruption detected: {str(e)}"
        )

@router.get("/personas/{name}", response_model=PersonaFull)
async def get_persona_by_name(name: str):
    """
    Returns full data for the named :Persona:, matched case-insensitively.
    """
    persona = persona_registry.get_by_name(name)
    
    if not persona:
        logger.warning(f"Persona lookup failed for name: {name}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Persona with name '{name}' not found."
        )
    
    try:
        return PersonaFull(**persona)
    except Exception as e:
        logger.error(f"Failed to serialize persona '{name}': {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal error processing persona data: {str(e)}"
        )

@router.post("/personas/{name}/chat", response_model=ChatResponse)
async def persona_chat(name: str, req: ChatRequest):
    """
    POST /api/personas/{name}/chat returns a generated reply from the specific persona.
    Stateless: the full conversation history is passed with each request.
    Implements :codeplain::AdditionalFunctionality:.
    """
    # 1. Lookup Persona
    persona_data = persona_registry.get_by_name(name)
    if not persona_data:
        logger.error(f"Chat attempt failed: Persona '{name}' not found.")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Persona with name '{name}' not found."
        )

    # 2. Execute Chat via Agent
    try:
        # Prepare history as a list of dicts for the PersonaAgent
        history_dicts = [m.model_dump() for m in req.history]

        agent = PersonaAgent(persona_data)
        reply_text = agent.chat(history=history_dicts, message=req.message)
        
        return ChatResponse(
            persona=persona_data.get("name", name),
            reply=reply_text
        )
    except Exception as e:
        logger.error(f"PersonaAgent execution failed for persona '{name}': {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate chat reply for persona '{name}': {str(e)}"
        )

@router.post("/archetypes/insights", response_model=InsightsResult)
async def get_archetype_insights(profile: UserProfile):
    """
    Returns archetype insights for a user profile.
    """
    if not profile.hobbies:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Hobby list cannot be empty."
        )

    try:
        profile_dict = profile.model_dump()
        profile_hash = cache.hash_obj({"type": "insights", "data": profile_dict})
        
        cached_result = cache.cache_get(ANALYSIS_CACHE_DIR, profile_hash)
        if cached_result:
            return InsightsResult(insights=cached_result)

        client = OpenAI(base_url=LLMConfig.LLM_BASE_URL, api_key=LLMConfig.LLM_API_KEY)
        user_content = f"User Profile:\n{json.dumps(profile_dict, indent=2)}"
        
        response = client.chat.completions.create(
            model=LLMConfig.LLM_MODEL,
            messages=[
                {"role": "system", "content": INSIGHTS_SYSTEM_PROMPT},
                {"role": "user", "content": user_content}
            ],
            response_format={"type": "json_object"},
            timeout=60.0
        )

        raw_content = response.choices[0].message.content
        repaired = repair_json(raw_content)
        parsed = json.loads(repaired)
        
        insights_list = parsed.get("insights", [])
        insights_map = {item["archetype"]: item for item in insights_list if isinstance(item, dict) and "archetype" in item}
        
        final_insights = []
        for arch in CANONICAL_ARCHETYPES:
            if arch in insights_map:
                final_insights.append(ArchetypeInsight(**insights_map[arch]))
            else:
                final_insights.append(ArchetypeInsight(archetype=arch, pros=[], cons=[]))

        cache.cache_set(ANALYSIS_CACHE_DIR, profile_hash, [i.model_dump() for i in final_insights])
        return InsightsResult(insights=final_insights)

    except Exception as e:
        logger.exception("Failed to generate archetype insights.")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal Server Error: {str(e)}"
        )