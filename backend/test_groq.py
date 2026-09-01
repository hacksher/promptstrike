import asyncio
import litellm

async def test_groq():
    models = [
        "groq/llama-3.3-70b-versatile",
        "groq/llama-3.1-8b-instant",
        "groq/llama3-70b-8192",
        "groq/mixtral-8x7b-32768"
    ]
    for m in models:
        try:
            print(f"Testing: {m}")
            await litellm.acompletion(
                model=m,
                messages=[{"role": "user", "content": "hi"}],
                api_key="gsk_test123"
            )
        except Exception as e:
            print(f"  Result: {type(e).__name__} -> {e}")

asyncio.run(test_groq())
