import os
from typing import Tuple, List
import PyPDF2
from app.services.ai_service import generate_gemini_response

async def extract_text_from_pdf(file_path: str) -> str:
    text = ""
    with open(file_path, 'rb') as f:
        reader = PyPDF2.PdfReader(f)
        for page in reader.pages:
            text += page.extract_text() + "\n"
    return text

async def process_document_with_gemini(file_path: str) -> Tuple[str, str]:
    # Extract text
    text = await extract_text_from_pdf(file_path)
    if not text.strip():
        return "No text could be extracted.", ""

    # Summarization prompt
    summary_prompt = f"Summarize the following academic text in 3-5 sentences:\n\n{text[:3000]}"
    summary = await generate_gemini_response(summary_prompt)

    # Keyword extraction prompt
    keywords_prompt = f"Extract the key concepts or keywords from the following text. Return as a comma-separated list:\n\n{text[:3000]}"
    keywords_response = await generate_gemini_response(keywords_prompt)
    keywords = keywords_response.strip()

    return summary, keywords