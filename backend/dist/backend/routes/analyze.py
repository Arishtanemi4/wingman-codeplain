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
    # Lenient: the frontend strips some fields (e.g. cached) before submitting,
    # so defaults keep an attached photo from failing request validation.
    image_hash: str = ""
    cached: bool = False
    description: str = ""
    scores: dict = Field(default_factory=dict)
    overall: float = 0.0
    improvement: str = ""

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
    appeals_to: List[str] = Field(default_factory=list)
    improvement_direction: str = ""
    standout_tip: str = ""

    @field_validator("appeals_to", mode="before")
    @classmethod
    def coerce_appeals_to(cls, v):
        # The LLM sometimes nests dicts/objects inside this list. Keep only strings.
        if isinstance(v, str):
            return [v]
        if not isinstance(v, list):
            return []
        return [x for x in v if isinstance(x, str)]

class ArchetypeGap(BaseModel):
    archetype: str
    reason: str = ""
    quick_win: str = ""

class AnalysisResult(BaseModel):
    summary: str = ""
    hobby_feedback: List[HobbyFeedback] = Field(default_factory=list)
    archetype_gaps: List[ArchetypeGap] = Field(default_factory=list)
    top_recommendations: List[str] = Field(default_factory=list)

    @field_validator("hobby_feedback", mode="before")
    @classmethod
    def coerce_hobby_feedback(cls, v):
        # Drop malformed entries that are not objects so one bad item can't fail the whole response.
        if not isinstance(v, list):
            return []
        return [x for x in v if isinstance(x, dict)]

    @field_validator("archetype_gaps", mode="before")
    @classmethod
    def coerce_archetype_gaps(cls, v):
        if not isinstance(v, list):
            return []
        return [x for x in v if isinstance(x, dict)]

    @field_validator("top_recommendations", mode="before")
    @classmethod
    def coerce_top_recommendations(cls, v):
        if not isinstance(v, list):
            return []
        return [x for x in v if isinstance(x, str)]

# --- Prompt ---

ANALYSIS_SYSTEM_PROMPT = """You are an expert dating profile strategist. 
Analyze the provided male user profile and return a JSON object.
The response MUST include:
- summary: 2-3 sentence overall read of the profile's vibe.
- hobby_feedback: list of objects (one for every hobby provided) containing 'hobby', 'appeals_to' (1-3 archetypes), 'improvement_direction', and 'standout_tip'.
- archetype_gaps: 2-3 objects containing 'archetype', 'reason', and 'quick_win'.
- top_recommendations: 3-5 specific strings.

Use these archetypes only: intellectual, creative, adventurer, careerist, nurturer, rebel, social_butterfly, homebody, athlete, spiritualist, free_spirit, traditionalist.

STRICT OUTPUT RULES:
- 'appeals_to' MUST be a flat array of 1-3 archetype strings only (e.g. ["intellectual", "creative"]). Never put objects inside it.
- 'archetype_gaps' and 'top_recommendations' are TOP-LEVEL keys, siblings of 'hobby_feedback' and 'summary'. Never nest them inside another field.
- Return one single flat JSON object with exactly these four top-level keys: summary, hobby_feedback, archetype_gaps, top_recommendations.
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
        from_cache = False

        if cached_result:
            logger.info(f"Cache hit for ProfileHash: {profile_hash}")
            final_result_data = cached_result
            from_cache = True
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

        # 5. Validate / coerce the data BEFORE caching so only clean results are persisted.
        result = AnalysisResult(**final_result_data)
        validated_data = result.model_dump()

        # 6. Update cache only on a fresh (validated) result.
        if not from_cache:
            cache.cache_set(ANALYSIS_CACHE_DIR, profile_hash, validated_data)

        # 7. Additional Functionality: Append to User Analytics Store
        if profile.username:
            user_store.append_analysis(profile.username, profile_dict, validated_data)

        return result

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