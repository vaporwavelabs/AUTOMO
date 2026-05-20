import httpx
import logging
from typing import Dict, Any

logger = logging.getLogger(__name__)

class OllamaConnector:
    def __init__(self, base_url="http://localhost:11434"):
        self.base_url = base_url

    async def check_health(self) -> bool:
        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(self.base_url)
                return response.status_code == 200
        except Exception:
            return False

    async def unload_model(self, model_name: str):
        """Releases the model from VRAM by setting keep_alive to 0."""
        url = f"{self.base_url}/api/generate"
        payload = {
            "model": model_name,
            "keep_alive": 0
        }
        try:
            async with httpx.AsyncClient() as client:
                # We don't care about the response text, just pinging it to unload
                await client.post(url, json=payload, timeout=5.0)
            logger.info(f"Unloaded {model_name} from VRAM.")
        except Exception as e:
            logger.error(f"Failed to unload {model_name}: {e}")

    async def generate_response(self, model: str, prompt: str, system: str = "", temperature: float = 0.7, context_length: int = 2048) -> str:
        """Generates a text response from the local LLM."""
        url = f"{self.base_url}/api/generate"
        payload = {
            "model": model,
            "prompt": prompt,
            "system": system,
            "stream": False,
            "options": {
                "num_ctx": context_length,
                "num_predict": 4096,
                "temperature": temperature
            }
        }
        
        try:
            async with httpx.AsyncClient(timeout=600.0) as client:
                response = await client.post(url, json=payload)
                response.raise_for_status()
                data = response.json()
                return data.get("response", "")
        except httpx.HTTPStatusError as e:
            err_msg = e.response.text
            logger.error(f"LLM Generation failed (HTTP {e.response.status_code}): {err_msg}")
            
            if e.response.status_code == 404 and "not found" in err_msg.lower():
                return f"SYSTEM FAULT: Assigned model '{model}' is missing or uninstalled. Please re-assign an available local model via my profile settings."
                
            return f"ERROR: HTTP {e.response.status_code} - {err_msg}"
        except Exception as e:
            logger.error(f"LLM Generation failed: {type(e).__name__} - {e}")
            return f"ERROR: {type(e).__name__} - {str(e)}"

ollama = OllamaConnector()
