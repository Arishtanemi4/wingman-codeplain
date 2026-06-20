import json
import random
import logging
from pathlib import Path
from typing import List, Dict, Optional
from backend.gen.config import PERSONAS_DIR

logger = logging.getLogger(__name__)

class PersonaRegistry:
    """
    Loads and manages the 108 simulated female personas.
    Implements part of :Persona: and :ProfileEvaluator: logic.
    """
    def __init__(self):
        self.personas: List[Dict] = []
        self._load_personas()

    def _load_personas(self):
        try:
            if not PERSONAS_DIR.exists():
                logger.error(f"Personas directory not found at {PERSONAS_DIR}")
                return

            for p_file in PERSONAS_DIR.glob("*.json"):
                try:
                    with open(p_file, "r", encoding="utf-8") as f:
                        self.personas.append(json.load(f))
                except Exception as e:
                    logger.error(f"Failed to load persona file {p_file}: {e}")
            
            logger.info(f"Loaded {len(self.personas)} personas into registry.")
        except Exception as e:
            logger.critical(f"Fatal error loading persona registry: {e}")

    def get_representative(self, archetype: str) -> Optional[Dict]:
        """
        Returns one random representative persona for the given archetype.
        """
        return self.get_random(archetype)

    def get_random(self, archetype: Optional[str] = None) -> Optional[Dict]:
        """
        Returns one random :Persona: with full data.
        An archetype query parameter restricts the random pick to that :Archetype:.
        """
        source = self.personas
        if archetype:
            source = [p for p in self.personas if p.get("archetype") == archetype]
        
        if not source:
            logger.warning(f"No personas available for random selection (Archetype filter: {archetype})")
            return None
            
        return random.choice(source)

    def get_by_name(self, name: str) -> Optional[Dict]:
        """
        Returns full data for the named :Persona:, matched case-insensitively.
        Implements part of :codeplain::AdditionalFunctionality:.
        """
        if not name:
            return None
            
        search_name = name.strip().lower()
        for p in self.personas:
            if p.get("name", "").lower() == search_name:
                return p
        return None

# Singleton instance
persona_registry = PersonaRegistry()