import pytest
from app.services.ai_service import generate_gemini_response

@pytest.mark.asyncio
async def test_generate_gemini_response():
    response = await generate_gemini_response("Hello, world!")
    assert response is not None