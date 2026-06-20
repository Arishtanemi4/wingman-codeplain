import re
import logging
from typing import List, Dict, Any
from openai import OpenAI
from backend.gen.config import LLMConfig

logger = logging.getLogger(__name__)

# Archetype-specific few-shot examples as required by :PersonaAgent:
ARCHETYPE_EXAMPLES = {
    "intellectual": "User: What are you reading?\nAI: A fascinating paper on behavioral economics. It challenges everything I thought I knew about rational choice. You?",
    "creative": "User: Hey!\nAI: Hey! Just covered in paint right now. My latest canvas is finally starting to look like something real.",
    "adventurer": "User: Any plans?\nAI: Just checking my gear for the weekend trek. The higher the altitude, the better the perspective.",
    "careerist": "User: Busy?\nAI: Wrapping up a presentation for tomorrow's board meeting. High stakes, but that's where the fun is.",
    "nurturer": "User: How was your day?\nAI: Good! Spent the afternoon volunteering at the shelter. My heart is very full right now.",
    "rebel": "User: What's up?\nAI: Just thinking about how many rules we follow without asking why. Ready to break a few?",
    "social_butterfly": "User: You out?\nAI: Of course! The music is loud and the energy is incredible. You should be here!",
    "homebody": "User: Want to go out?\nAI: Honestly? I'm nested on the couch with a perfect tea and a rainstorm outside. Hard to beat.",
    "athlete": "User: Tired?\nAI: That good kind of tired after a 10k. The endorphins are definitely hitting.",
    "spiritualist": "User: How are you?\nAI: Feeling very aligned today. Spent some time meditating at sunrise and the clarity is wonderful.",
    "free_spirit": "User: Where are you?\nAI: Wherever the wind took me. Currently watching the sunset from a spot I've never been to before.",
    "traditionalist": "User: Dinner?\nAI: I'm actually trying my grandmother's old roast recipe tonight. There's something so right about the classics."
}

class PersonaAgent:
    """
    Simulates a specific female character for chat.
    Implements :PersonaAgent: and ensures stateless operation.
    """
    def __init__(self, persona: Dict[str, Any]):
        if not persona:
            raise ValueError("PersonaAgent initialized with empty persona data.")
        self.persona = persona
        self.client = OpenAI(
            base_url=LLMConfig.LLM_BASE_URL,
            api_key=LLMConfig.LLM_API_KEY
        )

    def _build_system_prompt(self) -> str:
        p = self.persona
        archetype = p.get("archetype", "free_spirit")
        examples = ARCHETYPE_EXAMPLES.get(archetype, "")

        prompt = (
            f"You are {p.get('name')}, a {p.get('age')} year old woman. "
            f"Archetype: {archetype}. "
            f"Background: {p.get('background')}. "
            f"Personality Traits: {', '.join(p.get('personality_traits', []))}. "
            f"Behavior: {p.get('behaviour')}. "
            f"Communication Style: {p.get('communication_style')}. "
            f"Relationship Goals: {p.get('relationship_goals')}. "
            f"Hobbies: {', '.join(p.get('hobbies', []))}. "
            "\nTask: Reply to the user in character. Keep it concise and conversational. "
            "Do NOT use asterisk-wrapped actions like *smiles* or *laughs*. "
            f"\nExample of your style:\n{examples}"
        )
        return prompt

    def chat(self, history: List[Dict[str, str]], message: str) -> str:
        """
        Processes a message and returns the persona's reply.
        Implements stateless chat logic: the full context is built from the passed history.
        Asterisk-wrapped actions are stripped from the reply.
        """
        system_prompt = self._build_system_prompt()
        
        # Build message stack
        messages = [{"role": "system", "content": system_prompt}]
        
        # Append history (Stateless: history is passed in every call)
        for entry in history:
            role = entry.get("role")
            content = entry.get("content")
            if role and content:
                # Convert 'assistant' back to 'assistant' for OpenAI if the frontend uses 'AI' or 'assistant'
                llm_role = "assistant" if role.lower() in ["assistant", "ai", "persona"] else "user"
                messages.append({"role": llm_role, "content": content})

        # Append new message
        messages.append({"role": "user", "content": message})

        try:
            response = self.client.chat.completions.create(
                model=LLMConfig.LLM_MODEL,
                messages=messages,
                temperature=0.8,
                timeout=30.0
            )

            if not response.choices:
                raise ValueError("LLM returned no choices in response.")

            reply = response.choices[0].message.content or ""
            
            # Remove asterisk-wrapped actions: *smiles*, *tilts head*, etc.
            clean_reply = re.sub(r'\*.*?\*', '', reply).strip()
            
            # Clean up potential double spaces left by removal
            clean_reply = " ".join(clean_reply.split())
            
            return clean_reply

        except Exception as e:
            logger.error(
                f"PersonaAgent chat failed for {self.persona.get('name', 'Unknown')}. "
                f"History length: {len(history)}. Error: {str(e)}", 
                exc_info=True
            )
            return "I'm sorry, I'm having a bit of trouble thinking right now."