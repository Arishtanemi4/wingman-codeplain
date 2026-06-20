import json
import asyncio
import logging
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from backend.gen.config import EVAL_CACHE_DIR
from backend.cache import cache
from backend.user_store import user_store
from backend.routes.analyze import UserProfile
from backend.agents.evaluator import ProfileEvaluator

# Configure logging for production-grade debugging
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/evaluate", tags=["evaluate"])

CANONICAL_ARCHETYPES = [
    "intellectual", "creative", "adventurer", "careerist",
    "nurturer", "rebel", "social_butterfly", "homebody",
    "athlete", "spiritualist", "free_spirit", "traditionalist"
]

@router.post("/stream")
async def evaluate_profile_stream(profile: UserProfile):
    """
    Streams :EvaluationResult: objects via SSE and writes results incrementally to disk.
    Implements :SSEStream: and :codeplain::AdditionalFunctionality:.
    """
    profile_dict = profile.model_dump()
    profile_hash = cache.hash_obj(profile_dict)
    
    async def event_generator():
        try:
            # 1. Cache Check
            cached_report = cache.cache_get(EVAL_CACHE_DIR, profile_hash)
            
            if cached_report:
                logger.info(f"Cache hit for EvaluationReport: {profile_hash}")
                file_path = str(EVAL_CACHE_DIR / f"{profile_hash}.json")
                
                yield f"data: {json.dumps({'type': 'start', 'total': 12, 'cached': True, 'file_path': file_path})}\n\n"
                
                evaluations = cached_report.get("evaluations", [])
                for i, result in enumerate(evaluations):
                    yield f"data: {json.dumps({
                        'type': 'result', 
                        'index': i, 
                        'archetype': result.get('_archetype'), 
                        'data': result,
                        'cached': True
                    })}\n\n"
                
                # Persistence to Analytics Store on Cache Hit
                if profile.username:
                    user_store.append_evaluation(profile.username, profile_dict, evaluations)
                
                yield f"data: {json.dumps({'type': 'done', 'total': 12, 'cached': True, 'file_path': file_path})}\n\n"
                return

            # 2. Cache Miss - Live Evaluation with Incremental Writing
            logger.info(f"Cache miss for EvaluationReport: {profile_hash}. Starting sequential evaluation.")
            
            final_file_path = str(EVAL_CACHE_DIR / f"{profile_hash}.json")
            
            # Initialize the report skeleton
            report = {
                "profile_name": profile.name,
                "timestamp": datetime.now().isoformat(),
                "total": 0,
                "evaluations": []
            }

            # Start event
            yield f"data: {json.dumps({'type': 'start', 'total': 12, 'cached': False, 'file_path': final_file_path})}\n\n"
            
            for index, arch in enumerate(CANONICAL_ARCHETYPES):
                try:
                    # Run the synchronous LLM evaluation
                    result = await asyncio.to_thread(ProfileEvaluator.evaluate, arch, profile_dict)
                except Exception as e:
                    logger.error(f"Error evaluating archetype {arch} for profile {profile_hash}: {str(e)}", exc_info=True)
                    result = {
                        "agent_metadata": {"agent_name": "System", "compatibility_score": 0},
                        "psychological_critique": {
                            "first_impression": f"Simulation failed: {str(e)}", 
                            "perceived_value": "N/A", 
                            "dealbreakers_detected": "N/A"
                        },
                        "actionable_feedback": {"prompt_changes": "N/A", "direct_quote": "N/A"},
                        "_archetype": arch
                    }

                # Incremental Update
                report["evaluations"].append(result)
                report["total"] = len(report["evaluations"])
                
                # Save to cache file incrementally
                cache.cache_set(EVAL_CACHE_DIR, profile_hash, report)

                # Emit result immediately
                yield f"data: {json.dumps({
                    'type': 'result', 
                    'index': index, 
                    'archetype': arch, 
                    'data': result, 
                    'cached': False
                })}\n\n"

            # 3. Final Persistence to User Analytics Store (:codeplain::AdditionalFunctionality:)
            if profile.username:
                try:
                    user_store.append_evaluation(profile.username, profile_dict, report["evaluations"])
                except Exception as e:
                    logger.error(f"Failed to append evaluation to user store for {profile.username}: {str(e)}", exc_info=True)

            # Final done event
            yield f"data: {json.dumps({'type': 'done', 'total': 12, 'cached': False, 'file_path': final_file_path})}\n\n"

        except Exception as e:
            logger.exception(f"Critical error in SSE evaluation stream for profile {profile_hash}")
            yield f"data: {json.dumps({'type': 'error', 'message': f'Internal Stream Error: {str(e)}'})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")