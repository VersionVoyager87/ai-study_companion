import google.generativeai as genai
from app.config import settings
import logging

logger = logging.getLogger(__name__)

def get_gemini_client():
    """Get Gemini AI client"""
    genai.configure(api_key=settings.GEMINI_API_KEY)
    model = genai.GenerativeModel(settings.GEMINI_MODEL)
    return model

async def generate_gemini_response(prompt: str) -> str:
    """Generate response from Gemini AI"""
    try:
        model = get_gemini_client()
        response = model.generate_content(prompt)
        return response.text
    except Exception as e:
        logger.error(f"Gemini API error: {e}")
        raise