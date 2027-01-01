"""Restricted Python execution for the analyst agent.

The analyst's LLM writes code; this runs it with a short list of built-ins
and a few data libraries, and captures what it prints.

Limits to know (and to say in an interview):
- ``import`` is impossible because ``__import__`` is not in the built-ins.
- This is a guard against casual misuse, not a security boundary: code run
  with ``exec`` in CPython can escape it. Untrusted users need a separate
  process or container.
- ``timeout`` is accepted but not enforced yet.
"""

import io
import json
import math
import statistics
import traceback
from contextlib import redirect_stderr, redirect_stdout
from typing import Any

import numpy
import pandas

from ..utils.config import get_config
from ..utils.logger import AgentLogger

logger = AgentLogger("python_repl")

TRUNCATED_MARKER = "\n... (output truncated)"

SAFE_BUILTINS = {
    builtin.__name__: builtin
    for builtin in (
        abs, all, any, bool, dict, enumerate, filter, float, format, frozenset,
        int, isinstance, len, list, map, max, min, pow, print, range, repr,
        reversed, round, set, sorted, str, sum, tuple, type, zip,
    )
}

# Names the generated code can use without importing anything
PRELOADED_MODULES = {
    "np": numpy,
    "numpy": numpy,
    "pd": pandas,
    "pandas": pandas,
    "statistics": statistics,
    "math": math,
    "json": json,
}


def execute_python(
    code: str,
    timeout: int | None = None,
    max_output_length: int | None = None,
) -> dict[str, Any]:
    """Run ``code`` and return ``{"success", "output", "error"}``. Never raises."""
    repl_config = get_config().tools.python_repl
    max_output_length = repl_config.max_output_length if max_output_length is None else max_output_length
    logger.info("Executing Python code", {"code_length": len(code)})

    stdout = io.StringIO()
    stderr = io.StringIO()
    sandbox_globals: dict[str, Any] = {"__builtins__": SAFE_BUILTINS, **PRELOADED_MODULES}

    try:
        with redirect_stdout(stdout), redirect_stderr(stderr):
            exec(code, sandbox_globals)
    except Exception as error:
        logger.error(f"Code execution failed: {error}")
        return {"success": False, "output": stdout.getvalue(), "error": traceback.format_exc()}

    output = stdout.getvalue()
    if len(output) > max_output_length:
        output = output[:max_output_length] + TRUNCATED_MARKER

    logger.info("Code execution successful", {"output_length": len(output)})
    return {"success": True, "output": output, "error": stderr.getvalue() or None}
