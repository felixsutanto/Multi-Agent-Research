"""Pick the chat model every agent uses.

Usage from an agent:

    llm = create_llm(temperature=0)
    reply = await (prompt | llm).ainvoke({...})

The provider is chosen from the keys that are set: Groq (free tier, Llama 3.3
70B) when GROQ_API_KEY exists, otherwise OpenAI. With no key at all, Groq is
chosen so the error message points to the free option.
"""

import os
from typing import Literal

from langchain_core.language_models.chat_models import BaseChatModel

from .config import get_config, get_groq_api_key, get_openai_api_key
from .logger import setup_logger

logger = setup_logger("llm_provider")

LLMProvider = Literal["openai", "groq"]

GROQ_MODEL = "llama-3.3-70b-versatile"


def get_llm_provider() -> LLMProvider:
    if os.getenv("GROQ_API_KEY"):
        return "groq"
    if os.getenv("OPENAI_API_KEY"):
        return "openai"
    return "groq"


def create_llm(temperature: float | None = None, max_tokens: int | None = None) -> BaseChatModel:
    """Create a chat model; unset arguments fall back to ``llm`` in config.yaml."""
    config = get_config()
    temperature = config.llm.temperature if temperature is None else temperature
    max_tokens = config.llm.max_tokens if max_tokens is None else max_tokens

    if get_llm_provider() == "groq":
        from langchain_groq import ChatGroq

        logger.info(f"Using Groq ({GROQ_MODEL})")
        return ChatGroq(
            model=GROQ_MODEL,
            temperature=temperature,
            max_tokens=max_tokens,
            api_key=get_groq_api_key(),
        )

    from langchain_openai import ChatOpenAI

    logger.info(f"Using OpenAI ({config.llm.model})")
    return ChatOpenAI(
        model=config.llm.model,
        temperature=temperature,
        max_tokens=max_tokens,
        api_key=get_openai_api_key(),
        timeout=config.llm.timeout,
    )
