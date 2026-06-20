import json
import logging
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, Optional, List

from backend.gen.config import USER_PROFILES_DIR

logger = logging.getLogger(__name__)

class UserAnalyticsStore:
    """
    Handles per-user history written to backend/gen/user_profiles/{username}.json.
    Implements :UserAnalyticsStore: functionality.
    """

    @staticmethod
    def append_analysis(username: str, profile: Dict[str, Any], analysis: Dict[str, Any]) -> None:
        """
        Appends an analysis result to the user's history file.
        """
        UserAnalyticsStore._append_entry(username, profile, "analysis", {"analysis": analysis})

    @staticmethod
    def append_evaluation(username: str, profile: Dict[str, Any], evaluations: List[Dict[str, Any]]) -> None:
        """
        Appends an evaluation report to the user's history file.
        """
        UserAnalyticsStore._append_entry(username, profile, "evaluation", {"evaluations": evaluations})

    @staticmethod
    def _append_entry(username: str, profile: Dict[str, Any], entry_type: str, payload: Dict[str, Any]) -> None:
        if not username:
            return

        file_path = USER_PROFILES_DIR / f"{username}.json"
        
        try:
            # Load existing data or initialize new
            data = {"username": username, "history": []}
            if file_path.exists():
                try:
                    with open(file_path, "r", encoding="utf-8") as f:
                        data = json.load(f)
                except (json.JSONDecodeError, IOError) as e:
                    logger.error(f"Failed to read existing user store for {username}: {e}. Overwriting.")

            # Construct the new history entry
            entry = {
                "type": entry_type,
                "timestamp": datetime.now().isoformat(),
                "profile_name": profile.get("name", "Unknown"),
                "profile": profile,
            }
            # Merge payload (analysis or evaluations)
            entry.update(payload)

            data["history"].append(entry)

            # Write back to file
            with open(file_path, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)
            
            logger.info(f"Successfully appended {entry_type} to user store for: {username}")

        except Exception as e:
            logger.error(f"Critical error writing to UserAnalyticsStore for {username}: {str(e)}", exc_info=True)

# Global instance
user_store = UserAnalyticsStore()