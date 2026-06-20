import json
import logging
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field, field_validator
from openai import OpenAI
from json_repair import repair_json

from backend.gen.config import LLMConfig, ANALYSIS_CACHE_DIR
from backend.cache import cache
from backend.user_store import user_store

# Configure logging for production-grade debugging
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/analyze", tags=["analyze"])

# --- Models ---

class PhotoAnalysis(BaseModel):
    image_hash: str
    cached: bool
    description: str
    scores: dict
    overall: float
    improvement: str

class UserProfile(BaseModel):
    name: str
    age: int = Field(..., ge=18, le=80)
    bio: str
    occupation: Optional[str] = None
    hobbies: List[str]
    image_descriptions: Optional[List[str]] = None
    image_analyses: Optional[List[PhotoAnalysis]] = None
    username: Optional[str] = None

    @field_validator("hobbies")
    @classmethod
    def check_hobbies_not_empty(cls, v):
        if not v or len(v) == 0:
            raise ValueError("At least one hobby is required.")
        return v

class HobbyFeedback(BaseModel):
    hobby: str
    appeals_to: List[str]
    improvement_direction: str
    standout_tip: str

class ArchetypeGap(BaseModel):
    archetype: str
    reason: str
    quick_win: str

class AnalysisResult(BaseModel):
    summary: str
    hobby_feedback: List[HobbyFeedback]
    archetype_gaps: List[ArchetypeGap]
    top_recommendations: List[str]

# --- Prompt ---

ANALYSIS_SYSTEM_PROMPT = """You are an expert dating profile strategist. 
Analyze the provided male user profile and return a JSON object.
The response MUST include:
- summary: 2-3 sentence overall read of the profile's vibe.
- hobby_feedback: list of objects (one for every hobby provided) containing 'hobby', 'appeals_to' (1-3 archetypes), 'improvement_direction', and 'standout_tip'.
- archetype_gaps: 2-3 objects containing 'archetype', 'reason', and 'quick_win'.
- top_recommendations: 3-5 specific strings.

Use these archetypes only: intellectual, creative, adventurer, careerist, nurturer, rebel, social_butterfly, homebody, athlete, spiritualist, free_spirit, traditionalist.
"""

@router.post("", response_model=AnalysisResult)
async def analyze_profile(profile: UserProfile):
    """
    Analyzes a user profile. 
    Implements :codeplain::AdditionalFunctionality::
    A successful analysis is appended to the :UserAnalyticsStore: when a username is provided.
    """
    try:
        # 1. Generate Profile Hash for Cache Lookup
        profile_dict = profile.model_dump()
        profile_hash = cache.hash_obj(profile_dict)
        
        # 2. Cache Lookup
        cached_result = cache.cache_get(ANALYSIS_CACHE_DIR, profile_hash)
        
        final_result_data = None

        if cached_result:
            logger.info(f"Cache hit for ProfileHash: {profile_hash}")
            final_result_data = cached_result
        else:
            # 3. LLM Call (Cache Miss)
            logger.info(f"Cache miss for ProfileHash: {profile_hash}. Requesting LLM analysis.")
            
            client = OpenAI(
                base_url=LLMConfig.LLM_BASE_URL,
                api_key=LLMConfig.LLM_API_KEY
            )

            user_content = f"Profile to analyze:\n{json.dumps(profile_dict, indent=2)}"
            
            try:
                response = client.chat.completions.create(
                    model=LLMConfig.LLM_MODEL,
                    messages=[
                        {"role": "system", "content": ANALYSIS_SYSTEM_PROMPT},
                        {"role": "user", "content": user_content}
                    ],
                    response_format={"type": "json_object"},
                    timeout=60.0
                )
            except Exception as e:
                logger.error(f"LLM call failed for profile analysis: {str(e)}")
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"LLM Provider Error: {str(e)}"
                )

            raw_content = response.choices[0].message.content
            if not raw_content:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="LLM returned empty analysis content."
                )

            # 4. JSON Repair and Parsing
            try:
                repaired_json = repair_json(raw_content)
                final_result_data = json.loads(repaired_json)
            except Exception as e:
                logger.error(f"Failed to parse LLM JSON for hash {profile_hash}. Content: {raw_content}")
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail=f"Failed to parse LLM analysis JSON: {str(e)}"
                )

            # 5. Update Cache
            cache.cache_set(ANALYSIS_CACHE_DIR, profile_hash, final_result_data)

        # 6. Additional Functionality: Append to User Analytics Store
        if profile.username:
            user_store.append_analysis(profile.username, profile_dict, final_result_data)
        
        return AnalysisResult(**final_result_data)

    except HTTPException:
        raise
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Validation Error: {str(ve)}"
        )
    except Exception as e:
        logger.exception(f"Unexpected error analyzing profile for hash {profile_hash if 'profile_hash' in locals() else 'unknown'}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal Server Error: {str(e)}"
        )