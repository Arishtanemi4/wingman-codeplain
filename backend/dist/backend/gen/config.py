import os
from pathlib import Path
from dotenv import load_dotenv

# Load env vars
load_dotenv()

# Base Directories
BASE_DIR = Path(__file__).resolve().parent.parent
GEN_DIR = BASE_DIR / "gen"
USER_PROFILES_DIR = GEN_DIR / "user_profiles"
EVALUATIONS_DIR = GEN_DIR / "evaluations"
PERSONAS_DIR = GEN_DIR / "personas"
FRAGMENTS_DIR = GEN_DIR / "fragments"

CACHE_DIR = BASE_DIR / "cache"
IMAGE_CACHE_DIR = CACHE_DIR / "images"
ANALYSIS_CACHE_DIR = CACHE_DIR / "analysis"
EVAL_CACHE_DIR = CACHE_DIR / "eval"

# Ensure directories exist
for path in [USER_PROFILES_DIR, EVALUATIONS_DIR, PERSONAS_DIR, 
             FRAGMENTS_DIR, IMAGE_CACHE_DIR, ANALYSIS_CACHE_DIR, EVAL_CACHE_DIR]:
    path.mkdir(parents=True, exist_ok=True)

# LLM Config
class LLMConfig:
    LLM_BASE_URL = os.getenv("LLM_BASE_URL", "https://integrate.api.nvidia.com/v1")
    LLM_MODEL = os.getenv("LLM_MODEL", "moonshotai/kimi-k2.6")
    VISION_MODEL = os.getenv("VISION_MODEL", "meta/llama-3.2-90b-vision-instruct")
    LLM_API_KEY = os.getenv("LLM_API_KEY", "")

USERS_CSV = BASE_DIR / "users.csv"