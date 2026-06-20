import json
import hashlib
from pathlib import Path
from typing import Any, Optional

class ContentCache:
    @staticmethod
    def hash_bytes(data: bytes) -> str:
        return hashlib.sha256(data).hexdigest()[:16]

    @staticmethod
    def hash_obj(obj: Any) -> str:
        # Sort keys to ensure consistent hashing
        dump = json.dumps(obj, sort_keys=True, separators=(",", ":")).encode("utf-8")
        return hashlib.sha256(dump).hexdigest()[:16]

    @staticmethod
    def cache_get(directory: Path, key: str) -> Optional[dict]:
        file_path = directory / f"{key}.json"
        if file_path.exists():
            try:
                with open(file_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception:
                return None
        return None

    @staticmethod
    def cache_set(directory: Path, key: str, data: Any) -> Path:
        directory.mkdir(parents=True, exist_ok=True)
        file_path = directory / f"{key}.json"
        with open(file_path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2)
        return file_path

cache = ContentCache()