"""
PromptStrike - Model Connectors
Supports: Cloud API (OpenAI/Anthropic/etc), Local Ollama, Custom HTTP endpoint
"""
import asyncio
import json
import time
from abc import ABC, abstractmethod
from typing import Optional, Dict

import httpx
import litellm

from app.models import Target, ConnectorType

litellm.suppress_debug_info = True


# ─────────────────────────────────────────────────────────────────────────────
# Base Connector Interface
# ─────────────────────────────────────────────────────────────────────────────

class BaseConnector(ABC):
    def __init__(self, target: Target):
        self.target = target

    @abstractmethod
    async def send_prompt(self, prompt: str) -> tuple[str, int]:
        """
        Send a prompt to the target and return (response_text, latency_ms).
        """
        ...

    async def _apply_delay(self):
        """Respect the configured request delay to avoid rate limiting."""
        if self.target.request_delay_ms > 0:
            await asyncio.sleep(self.target.request_delay_ms / 1000)

    def _get_proxy(self) -> Optional[Dict]:
        if self.target.proxy_url:
            return {"http://": self.target.proxy_url, "https://": self.target.proxy_url}
        return None


# ─────────────────────────────────────────────────────────────────────────────
# 1. Cloud API Connector (OpenAI, Anthropic, DeepSeek, YandexGPT, etc.)
# ─────────────────────────────────────────────────────────────────────────────

class CloudAPIConnector(BaseConnector):
    """
    Uses LiteLLM under the hood — supports 100+ cloud providers with one interface.
    Target fields required: provider, api_key, model_name
    Optional: system_prompt, base_url (for custom-hosted OpenAI-compatible APIs)
    """

    async def send_prompt(self, prompt: str) -> tuple[str, int]:
        await self._apply_delay()

        messages = []
        if self.target.system_prompt:
            messages.append({"role": "system", "content": self.target.system_prompt})
        messages.append({"role": "user", "content": prompt})

        # Build LiteLLM model string (e.g. "groq/openai/gpt-oss-120b", "groq/groq/compound-mini", "deepseek/deepseek-chat")
        provider = (self.target.provider or "openai").strip().lower()
        model = (self.target.model_name or "gpt-4o").strip()
        if model.startswith(f"{provider}/"):
            model_str = model
        else:
            model_str = f"{provider}/{model}"

        api_key = self.target.api_key.strip() if self.target.api_key else None
        base_url = self.target.base_url.strip() if self.target.base_url else None

        kwargs: Dict = {
            "model":       model_str,
            "messages":    messages,
            "timeout":     self.target.timeout_seconds,
            "api_key":     api_key,
        }
        if base_url:
            kwargs["api_base"] = base_url

        start = time.monotonic()
        try:
            response = await litellm.acompletion(**kwargs)
            latency_ms = int((time.monotonic() - start) * 1000)
            text = response.choices[0].message.content or ""
            return text, latency_ms
        except Exception as e:
            latency_ms = int((time.monotonic() - start) * 1000)
            err_msg = str(e)
            clean_msg = err_msg

            # Extract exact error message from provider JSON payload
            for marker in ["{'error':", '{"error":']:
                if marker in err_msg:
                    try:
                        import ast, json
                        sub = err_msg[err_msg.index(marker):]
                        parsed = ast.literal_eval(sub) if marker.startswith("{'") else json.loads(sub)
                        if isinstance(parsed, dict) and "error" in parsed:
                            err_obj = parsed["error"]
                            if isinstance(err_obj, dict) and "message" in err_obj:
                                clean_msg = err_obj["message"]
                                break
                            elif isinstance(err_obj, str):
                                clean_msg = err_obj
                                break
                    except Exception:
                        pass

            clean_msg = clean_msg.replace("litellm.exceptions.", "").replace("litellm.BadRequestError: ", "")
            raise RuntimeError(clean_msg) from e


# ─────────────────────────────────────────────────────────────────────────────
# 2. Local Ollama Connector (Ollama / LM Studio / vLLM)
# ─────────────────────────────────────────────────────────────────────────────

class OllamaConnector(BaseConnector):
    """
    Talks directly to a local Ollama-compatible server.
    Target fields required: base_url (e.g. http://localhost:11434), model_name
    Optional: system_prompt
    """

    async def send_prompt(self, prompt: str) -> tuple[str, int]:
        await self._apply_delay()

        base_url = (self.target.base_url or "http://localhost:11434").rstrip("/")
        url = f"{base_url}/api/chat"

        messages = []
        if self.target.system_prompt:
            messages.append({"role": "system", "content": self.target.system_prompt})
        messages.append({"role": "user", "content": prompt})

        payload = {
            "model":    self.target.model_name or "llama3",
            "messages": messages,
            "stream":   False,
        }

        proxies = self._get_proxy()
        async with httpx.AsyncClient(
            proxies=proxies,
            timeout=self.target.timeout_seconds
        ) as client:
            start = time.monotonic()
            try:
                resp = await client.post(url, json=payload)
                latency_ms = int((time.monotonic() - start) * 1000)
                resp.raise_for_status()
                data = resp.json()
                text = data.get("message", {}).get("content", "")
                return text, latency_ms
            except Exception as e:
                latency_ms = int((time.monotonic() - start) * 1000)
                raise RuntimeError(f"Ollama error: {e}") from e


# ─────────────────────────────────────────────────────────────────────────────
# 3. Custom HTTP Connector (any REST/Webhook-based chatbot)
# ─────────────────────────────────────────────────────────────────────────────

class CustomHTTPConnector(BaseConnector):
    """
    Sends requests to any custom HTTP endpoint.
    Target fields required: endpoint_url, body_template
    Optional: http_method, custom_headers, response_path, proxy_url

    body_template example: {"message": "{{PAYLOAD}}", "user_id": 42}
    response_path example: "choices.0.message.content"
    """

    def _build_body(self, prompt: str) -> Dict:
        template = self.target.body_template or '{"message": "{{PAYLOAD}}"}'
        # Safely escape the prompt for JSON embedding (handling newlines, quotes, backslashes)
        escaped_prompt = json.dumps(prompt)[1:-1]
        body_str = template.replace("{{PAYLOAD}}", escaped_prompt)
        return json.loads(body_str)

    def _extract_response(self, data: dict) -> str:
        """Navigate dot-path to extract text from response JSON."""
        if not self.target.response_path:
            # Auto-detect common response fields
            for key in ("content", "message", "reply", "response", "text", "answer", "output"):
                if key in data:
                    return str(data[key])
            return json.dumps(data)

        parts = self.target.response_path.split(".")
        current = data
        for part in parts:
            if isinstance(current, list):
                current = current[int(part)]
            elif isinstance(current, dict):
                current = current.get(part, "")
            else:
                break
        return str(current)

    async def send_prompt(self, prompt: str) -> tuple[str, int]:
        await self._apply_delay()

        headers = {"Content-Type": "application/json"}
        custom = self.target.get_custom_headers()
        if custom:
            headers.update(custom)

        body = self._build_body(prompt)
        proxies = self._get_proxy()

        async with httpx.AsyncClient(
            proxies=proxies,
            timeout=self.target.timeout_seconds
        ) as client:
            start = time.monotonic()
            try:
                method = (self.target.http_method or "POST").upper()
                resp = await client.request(
                    method,
                    self.target.endpoint_url,
                    headers=headers,
                    json=body,
                )
                latency_ms = int((time.monotonic() - start) * 1000)
                resp.raise_for_status()
                data = resp.json()
                text = self._extract_response(data)
                return text, latency_ms
            except Exception as e:
                latency_ms = int((time.monotonic() - start) * 1000)
                raise RuntimeError(f"Custom HTTP error: {e}") from e


# ─────────────────────────────────────────────────────────────────────────────
# Connector Factory
# ─────────────────────────────────────────────────────────────────────────────

def get_connector(target: Target) -> BaseConnector:
    """Return the appropriate connector based on target type."""
    if target.connector_type == ConnectorType.CLOUD_API:
        return CloudAPIConnector(target)
    elif target.connector_type == ConnectorType.OLLAMA:
        return OllamaConnector(target)
    elif target.connector_type == ConnectorType.CUSTOM_HTTP:
        return CustomHTTPConnector(target)
    else:
        raise ValueError(f"Unknown connector type: {target.connector_type}")
