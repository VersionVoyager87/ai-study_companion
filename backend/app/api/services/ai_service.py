import google.generativeai as genai
from app.config import settings

def get_gemini_client():
    genai.configure(api_key=settings.GEMINI_API_KEY)
    model = genai.GenerativeModel(settings.GEMINI_MODEL)
    return model

async def generate_gemini_response(prompt: str) -> str:
    model = get_gemini_client()
    response = model.generate_content(prompt)
    return response.text