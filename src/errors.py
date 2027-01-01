"""Errors raised by the research system.

Agents raise these where a problem is found. Each agent node catches them
at its own boundary (the node function) and turns them into an entry in
``state["errors"]``, so one failing agent never crashes the whole graph.
"""


class ResearchSystemError(Exception):
    """Base class for errors raised by this package."""


class MissingApiKeyError(ResearchSystemError, ValueError):
    """An API key the configured provider needs is not set.

    Also a ``ValueError`` so callers written before this class existed keep working.
    """

    def __init__(self, variable_name: str, hint: str = "") -> None:
        message = f"{variable_name} environment variable is not set"
        super().__init__(f"{message}. {hint}" if hint else message)
        self.variable_name = variable_name


class LLMResponseFormatError(ResearchSystemError, ValueError):
    """An LLM reply could not be parsed into the structure the prompt asked for."""
