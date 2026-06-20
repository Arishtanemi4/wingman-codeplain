import json
import logging
from typing import Dict, Any, Optional
from openai import OpenAI
from json_repair import repair_json

from backend.gen.config import LLMConfig
from backend.agents.registry import persona_registry

logger = logging.getLogger(__name__)

class ProfileEvaluator:
    """
    Evaluates a :UserProfile: against a single :Archetype: using the LLM.
    Implements :ProfileEvaluator:.
    """

    @staticmethod
    def evaluate(archetype: str, profile_dict: Dict[str, Any]) -> Dict[str, Any]:
        persona = persona_registry.get_representative(archetype)
        if not persona:
            raise ValueError(f"No persona available for archetype: {archetype}")

        client = OpenAI(
            base_url=LLMConfig.LLM_BASE_URL,
            api_key=LLMConfig.LLM_API_KEY
        )

        system_prompt = (
            f"You are {persona['name']}, a {persona['age']} year old woman. "
            f"Your archetype is '{archetype}'. Personality: {', '.join(persona['personality_traits'])}. "
            f"Communication style: {persona['communication_style']}. "
            f"Background: {persona['background']}. "
            "Evaluate the following male dating profile from your specific perspective. "
            "Return a JSON object with: "
            "agent_metadata: {agent_name: string, compatibility_score: 1-100}, "
            "psychological_critique: {first_impression: string, perceived_value: string, dealbreakers_detected: string}, "
            "actionable_feedback: {prompt_changes: string, direct_quote: string}."
        )

        try:
            response = client.chat.completions.create(
                model=LLMConfig.LLM_MODEL,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": f"Profile to evaluate: {json.dumps(profile_dict)}"}
                ],
                response_format={"type": "json_object"},
                timeout=60.0
            )

            raw_content = response.choices[0].message.content
            repaired = repair_json(raw_content)
            data = json.loads(repaired)

            # Post-processing and Validation
            if "agent_metadata" not in data:
                data["agent_metadata"] = {}
            
            data["agent_metadata"]["agent_name"] = persona["name"]
            
            # Coerce compatibility score
            score = data["agent_metadata"].get("compatibility_score", 50)
            try:
                data["agent_metadata"]["compatibility_score"] = max(1, min(100, int(float(score))))
            except (ValueError, TypeError):
                data["agent_metadata"]["compatibility_score"] = 50

            # Inject archetype key
            data["_archetype"] = archetype
            
            return data

        except Exception as e:
            logger.error(f"Evaluation failed for archetype {archetype}: {str(e)}", exc_info=True)
            # Return a graceful failure object
            return {
                "agent_metadata": {"agent_name": persona["name"], "compatibility_score": 0},
                "psychological_critique": {"first_impression": "Error during simulation.", "perceived_value": "N/A", "dealbreakers_detected": "N/A"},
                "actionable_feedback": {"prompt_changes": "N/A", "direct_quote": "N/A"},
                "_archetype": archetype
            }