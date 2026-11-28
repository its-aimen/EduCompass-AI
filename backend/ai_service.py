"""
ai_service.py
-------------
Talks to Gemma 4 through the Gemini API (Google AI Studio key).
"""

from google import genai
from google.genai import types
from dotenv import load_dotenv
import os
import re
import json
import time

# ======================================================
# Load Environment Variables (backend/key.env)
# ======================================================
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, "key.env"))

# Accept either variable name so the old key.env still works.
API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("GEMMA_API_KEY")

# Gemma 4 models supported by the Gemini API (checked against Google's docs):
#   gemma-4-26b-a4b-it  (faster)   |   gemma-4-31b-it  (bigger)
MODEL_NAME = os.getenv("GEMMA_MODEL", "gemma-4-26b-a4b-it")
FALLBACK_MODELS = ["gemma-4-31b-it", "gemini-2.5-flash"]
REQUEST_TIMEOUT_MS = 60000
RETRIES_PER_MODEL = 2

_client = None


def get_client():
    """Create the client lazily so the website still starts without a key."""
    global _client
    if _client is None:
        if not API_KEY:
            raise ValueError(
                "No API key found. Put GEMINI_API_KEY=your_key in backend/key.env"
            )
        _client = genai.Client(api_key=API_KEY, http_options=types.HttpOptions(timeout=REQUEST_TIMEOUT_MS))
    return _client


# ======================================================
# Load Prompt Template
# ======================================================
with open(os.path.join(BASE_DIR, "prompt.txt"), "r", encoding="utf-8") as f:
    PROMPT_TEMPLATE = f.read()


# ======================================================
# Helpers
# ======================================================
def extract_json(text):
    """Turn a model reply into a dict, even if it has ```json fences or extra text."""
    if not text:
        raise json.JSONDecodeError("empty response", "", 0)

    text = text.strip()
    text = re.sub(r"^```(?:json)?\s*", "", text)
    text = re.sub(r"\s*```$", "", text).strip()

    try:
        return json.loads(text)
    except json.JSONDecodeError:
        start, end = text.find("{"), text.rfind("}")
        if start != -1 and end > start:
            return json.loads(text[start:end + 1])
        raise


def _call_model(model, prompt):
    response = get_client().models.generate_content(model=model, contents=prompt)
    return response.text


# ======================================================
# Generate AI Recommendations
# ======================================================
LANGUAGE_NAMES = {
    "en": "English",
    "ur": "Urdu (اردو, written in Urdu script)",
    "hi": "Hindi (हिन्दी, written in Devanagari script)",
    "bn": "Bengali (বাংলা, written in Bengali script)",
    "ar": "Arabic (العربية)", "fa": "Persian (فارسی)", "es": "Spanish (Español)",
    "fr": "French (Français)", "de": "German (Deutsch)", "it": "Italian (Italiano)",
    "pt": "Portuguese (Português)", "ru": "Russian (Русский)", "tr": "Turkish (Türkçe)",
    "zh": "Simplified Chinese (中文)", "ja": "Japanese (日本語)", "ko": "Korean (한국어)",
    "id": "Indonesian (Bahasa Indonesia)",
}


def language_instruction(lang):
    """Extra prompt text so Gemma writes the human-readable values in `lang`."""
    if lang not in LANGUAGE_NAMES or lang == "en":
        return ""
    return (
        "\n\nLANGUAGE RULE: Write every human-readable string VALUE in "
        + LANGUAGE_NAMES[lang]
        + ". Keep ALL JSON keys exactly as specified in English. Keep the "
        "\"level\" field of skill_gap in English exactly (Have it | Good | "
        "Needs Improvement | Missing). Keep proper nouns (university and "
        "scholarship names, technologies) in their original spelling if "
        "that is more recognisable. Numbers may stay as digits."
    )


def generate_recommendations(student_data, lang="en"):
    prompt = PROMPT_TEMPLATE
    for key, value in student_data.items():
        prompt = prompt.replace("{" + key + "}", str(value))

    prompt += language_instruction(lang)

    last_error = None
    raw = None
    models_to_try = list(dict.fromkeys([MODEL_NAME] + FALLBACK_MODELS))

    for model in models_to_try:
        for attempt in range(RETRIES_PER_MODEL):
            try:
                raw = _call_model(model, prompt)
                return extract_json(raw)
            except json.JSONDecodeError:
                last_error = f"{model} returned invalid JSON."
            except ValueError as e:
                return {"error": str(e)}
            except Exception as e:
                last_error = f"{model}: {e}"
                msg = str(e).lower()
                # Authentication and permission errors will not be fixed by retrying.
                if any(term in msg for term in ("api key", "permission", "401", "403", "unauthorized")):
                    return {"error": f"Google API key or permission problem: {e}"}

            # Exponential backoff for temporary overload/rate-limit/network errors.
            if attempt < RETRIES_PER_MODEL - 1:
                time.sleep(2 ** attempt)

    return {
        "error": (
            "All configured AI models failed after retries. "
            "This may be temporary Google API overload (503), quota/rate limit (429), "
            "or a model-access issue. Please try again later. Last error: "
            + (last_error or "Unknown AI error")
        )
    }
