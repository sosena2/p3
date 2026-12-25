from collections import OrderedDict
from threading import Lock
import time
from typing import Any, Optional


class GeocodeCache:
    """Thread-safe in-memory TTL/LRU cache for geocoded address responses."""

    def __init__(self, max_size: int = 512, ttl_seconds: int = 3600):
        self.max_size = max_size
        self.ttl_seconds = ttl_seconds
        self._store: OrderedDict[str, tuple[float, dict[str, Any]]] = OrderedDict()
        self._lock = Lock()

    @staticmethod
    def _key(address: str) -> str:
        return " ".join(address.strip().lower().split())

    def get(self, address: str) -> Optional[dict[str, Any]]:
        key = self._key(address)
        now = time.monotonic()
        with self._lock:
            entry = self._store.get(key)
            if entry is None:
                return None
            expires_at, value = entry
            if now >= expires_at:
                del self._store[key]
                return None
            self._store.move_to_end(key)
            return dict(value)

    def set(self, address: str, value: dict[str, Any]) -> None:
        key = self._key(address)
        expires_at = time.monotonic() + self.ttl_seconds
        with self._lock:
            if key in self._store:
                self._store.move_to_end(key)
            self._store[key] = (expires_at, dict(value))
            while len(self._store) > self.max_size:
                self._store.popitem(last=False)

    def clear(self) -> None:
        with self._lock:
            self._store.clear()
