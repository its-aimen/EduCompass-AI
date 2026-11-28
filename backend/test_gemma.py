"""Check the configured Google AI key and model availability."""
import time
from ai_service import MODEL_NAME, FALLBACK_MODELS, API_KEY, get_client

if not API_KEY or "PASTE_YOUR" in API_KEY:
    raise SystemExit(
        "API KEY NOT CONFIGURED. Open backend/key.env and put your full Google AI Studio key after GEMINI_API_KEY=."
    )

print("API key loaded (the key itself will not be displayed).")
client = get_client()
working_models = []

for model in dict.fromkeys([MODEL_NAME] + FALLBACK_MODELS):
    print(f"\nTesting {model} ...")
    started = time.time()
    try:
        response = client.models.generate_content(
            model=model,
            contents="Reply with exactly: EduCompass connection successful"
        )
        answer = (response.text or "").strip()
        if not answer:
            raise RuntimeError("The model returned an empty response.")
        print(f"  SUCCESS ({time.time() - started:.1f}s): {answer[:180]}")
        working_models.append(model)
    except Exception as exc:
        print(f"  FAILED ({time.time() - started:.1f}s): {str(exc)[:350]}")

if working_models:
    print("\nConnection test passed. Working model(s): " + ", ".join(working_models))
else:
    raise SystemExit(
        "\nNo configured model responded. Check that the key belongs to Google AI Studio, "
        "the Gemini API is enabled for its project, quota is available, and the network is working. "
        "A 503 can be temporary provider overload."
    )
