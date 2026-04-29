"""OpenAI-compatible LLM client with streaming support."""
from openai import OpenAI


class LLMClient:
    def __init__(self, endpoint: str, api_key: str, model: str,
                 max_tokens: int = 2048, temperature: float = 0.3):
        self.client = OpenAI(base_url=endpoint, api_key=api_key)
        self.model = model
        self.max_tokens = max_tokens
        self.temperature = temperature

    def chat(self, messages: list[dict], stream: bool = False):
        """Send chat completion request.
        
        If stream=False, returns full content string.
        If stream=True, yields content chunks.
        """
        if stream:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                max_tokens=self.max_tokens,
                temperature=self.temperature,
                stream=True,
            )
            for chunk in response:
                if chunk.choices and chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content
        else:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=messages,
                max_tokens=self.max_tokens,
                temperature=self.temperature,
                stream=False,
            )
            return response.choices[0].message.content or ""
