import base64
import httpx
import json
import logging
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field, field_validator
from openai import OpenAI
from json_repair import repair_json

from backend.gen.config import LLMConfig, IMAGE_CACHE_DIR
from backend.cache import cache

# Setup logger for debugging purposes
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/image", tags=["image"])

class ImageAnalysisRequest(BaseModel):
    image_base64: Optional[str] = Field(None, description="Base64 encoded image string (no data: prefix)")
    image_url: Optional[str] = Field(None, description="Publicly accessible URL of the image")

    @field_validator("image_url")
    @classmethod
    def check_at_least_one(cls, v, info):
        if not v and not info.data.get("image_base64"):
            raise ValueError("Either image_base64 or image_url must be provided for analysis.")
        return v

class PhotoAnalysis(BaseModel):
    image_hash: str
    cached: bool
    description: str
    scores: Dict[str, float]
    overall: float
    improvement: str

class PhotoStrength(BaseModel):
    strength: float
    best: float
    weakestIndex: int
    weakestScore: float
    count: int

VISION_SYSTEM_PROMPT = """You are an expert aesthetic consultant. 
Analyze the image and provide a JSON response with:
- description: 2-3 sentence scene/vibe description.
- scores: a map of floats (1-10) for golden_ratio, lighting, contrast, facial_symmetry, physical_build.
- overall: float (1-10).
- improvement: one concrete tip."""

def clamp_score(value: Any, default: float = 5.0) -> float:
    """Clamps a value to the range [1.0, 10.0]. Falls back to default if non-numeric."""
    try:
        num = float(value)
        return max(1.0, min(10.0, num))
    except (ValueError, TypeError):
        return default

def aggregate_photo_score(analyses: List[PhotoAnalysis]) -> PhotoStrength:
    """
    Computes :PhotoStrength: from a list of :PhotoAnalysis: via aggregate_photo_score.
    Implements the formula:
    base = 0.5 * best_overall + 0.3 * first_photo_overall + 0.2 * avg_overall.
    penalty = max(0, 5 - worst_overall) * 0.5.
    strength = clamp(base - penalty, 1.0, 10.0) rounded to 1 decimal.
    """
    if not analyses:
        raise ValueError("Cannot aggregate scores for an empty list of analyses.")

    count = len(analyses)
    overalls = [a.overall for a in analyses]
    
    best_overall = max(overalls)
    worst_overall = min(overalls)
    avg_overall = sum(overalls) / count
    first_photo_overall = overalls[0]
    
    weakest_index = overalls.index(worst_overall)

    base = (0.5 * best_overall) + (0.3 * first_photo_overall) + (0.2 * avg_overall)
    penalty = max(0.0, 5.0 - worst_overall) * 0.5
    
    strength = max(1.0, min(10.0, base - penalty))
    
    return PhotoStrength(
        strength=round(strength, 1),
        best=best_overall,
        weakestIndex=weakest_index,
        weakestScore=worst_overall,
        count=count
    )

@router.post("/describe", response_model=PhotoAnalysis)
async def describe_image(req: ImageAnalysisRequest):
    """
    Scores a single photo. If the image has been processed before, 
    it returns the cached result immediately.
    """
    try:
        # 1. Acquire Image Bytes
        image_content: bytes = b""
        if req.image_base64:
            try:
                image_content = base64.b64decode(req.image_base64)
            except Exception as e:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Failed to decode base64 image: {str(e)}"
                )
        else:
            async with httpx.AsyncClient() as client:
                try:
                    resp = await client.get(req.image_url, timeout=10.0)
                    resp.raise_for_status()
                    image_content = resp.content
                except httpx.HTTPStatusError as e:
                    raise HTTPException(
                        status_code=e.response.status_code,
                        detail=f"External image URL returned error: {e.response.status_code} - {e.response.text}"
                    )
                except Exception as e:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Failed to fetch image from URL {req.image_url}: {str(e)}"
                    )

        if not image_content:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Empty image content received."
            )

        # 2. Cache Check
        img_hash = cache.hash_bytes(image_content)
        cached_data = cache.cache_get(IMAGE_CACHE_DIR, img_hash)
        
        if cached_data:
            logger.info(f"Cache hit for image hash: {img_hash}")
            cached_data["cached"] = True
            return PhotoAnalysis(**cached_data)

        # 3. Vision LLM Call
        logger.info(f"Cache miss for image hash: {img_hash}. Calling Vision LLM...")
        
        client = OpenAI(
            base_url=LLMConfig.LLM_BASE_URL, 
            api_key=LLMConfig.LLM_API_KEY
        )
        
        b64_img = base64.b64encode(image_content).decode('utf-8')
        image_data_url = f"data:image/jpeg;base64,{b64_img}"
        
        try:
            response = client.chat.completions.create(
                model=LLMConfig.VISION_MODEL,
                messages=[
                    {"role": "system", "content": VISION_SYSTEM_PROMPT},
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": "Analyze this photo and return valid JSON."},
                            {"type": "image_url", "image_url": {"url": image_data_url}}
                        ]
                    }
                ],
                response_format={"type": "json_object"},
                timeout=120.0
            )
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"LLM Provider Error (Vision Model): {str(e)}"
            )

        raw_content = response.choices[0].message.content
        if not raw_content:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="LLM returned empty content."
            )

        # 4. Repair and Parse
        try:
            repaired_json = repair_json(raw_content)
            parsed = json.loads(repaired_json)
        except Exception as e:
            logger.error(f"JSON Repair failed. Raw content: {raw_content}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
                detail=f"LLM returned unparseable JSON even after repair. Error: {str(e)}"
            )

        # 5. Structure, Clamp, and Fallback
        scores_raw = parsed.get("scores", {})
        keys = ["golden_ratio", "lighting", "contrast", "facial_symmetry", "physical_build"]
        
        # Process sub-scores with clamping
        processed_scores = {k: clamp_score(scores_raw.get(k)) for k in keys}
        
        # Determine Overall Score
        raw_overall = parsed.get("overall")
        try:
            # Try to parse and clamp the provided overall
            overall_val = float(raw_overall)
            overall_val = max(1.0, min(10.0, overall_val))
        except (TypeError, ValueError):
            # Fallback to mean of sub-scores if non-numeric or missing
            logger.warning(f"Invalid overall score '{raw_overall}' from LLM. Falling back to mean.")
            overall_val = sum(processed_scores.values()) / len(processed_scores)
            overall_val = round(overall_val, 2)

        analysis_data = {
            "image_hash": img_hash,
            "cached": False,
            "description": parsed.get("description", "No description provided."),
            "scores": processed_scores,
            "overall": overall_val,
            "improvement": parsed.get("improvement", "No specific improvement suggested.")
        }

        # Save to cache
        cache.cache_set(IMAGE_CACHE_DIR, img_hash, analysis_data)
        
        return PhotoAnalysis(**analysis_data)

    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Unexpected error in image description endpoint")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, 
            detail=f"Image analysis failed: {str(e)}"
        )

@router.post("/aggregate", response_model=PhotoStrength)
async def aggregate_photos(analyses: List[PhotoAnalysis]):
    """
    Endpoint to compute aggregated photo strength from multiple analyses.
    Implements :codeplain::AdditionalFunctionality:.
    """
    try:
        return aggregate_photo_score(analyses)
    except ValueError as ve:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(ve)
        )
    except Exception as e:
        logger.error(f"Unexpected error in aggregate_photos: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to aggregate photo scores: {str(e)}"
        )