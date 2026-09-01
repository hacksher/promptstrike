import asyncio
import litellm

async def test_deepseek():
    # Test LiteLLM model routing for DeepSeek
    try:
        model = "deepseek/deepseek-chat"
        print(f"Testing model string: {model}")
        resp = await litellm.acompletion(
            model=model,
            messages=[{"role": "user", "content": "hi"}],
            api_key="sk-test",
            api_base="https://api.deepseek.com"
        )
    except Exception as e:
        print(f"Exception type: {type(e)}")
        print(f"Exception message: {e}")

asyncio.run(test_deepseek())
