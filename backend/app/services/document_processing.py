import os
from typing import Tuple, List
import PyPDF2
import docx
from app.services.ai_service import generate_gemini_response
import logging

logger = logging.getLogger(__name__)

async def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from PDF file"""
    text = ""
    try:
        with open(file_path, 'rb') as f:
            reader = PyPDF2.PdfReader(f)
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        return text
    except Exception as e:
        logger.error(f"Error extracting text from PDF: {e}")
        return ""

async def extract_text_from_docx(file_path: str) -> str:
    """Extract text from DOCX file"""
    try:
        doc = docx.Document(file_path)
        text = "\n".join([paragraph.text for paragraph in doc.paragraphs])
        return text
    except Exception as e:
        logger.error(f"Error extracting text from DOCX: {e}")
        return ""

async def extract_text_from_txt(file_path: str) -> str:
    """Extract text from TXT file"""
    try:
        with open(file_path, 'r', encoding='utf-8', errors='ignore') as f:
            return f.read()
    except Exception as e:
        logger.error(f"Error extracting text from TXT: {e}")
        return ""

async def extract_text_from_file(file_path: str) -> str:
    """Extract text based on file extension"""
    ext = os.path.splitext(file_path)[1].lower()
    
    if ext == '.pdf':
        return await extract_text_from_pdf(file_path)
    elif ext == '.docx':
        return await extract_text_from_docx(file_path)
    elif ext == '.txt':
        return await extract_text_from_txt(file_path)
    else:
        logger.warning(f"Unsupported file type: {ext}")
        return ""

async def process_document_with_gemini(file_path: str) -> Tuple[str, str]:
    """Process document with Gemini AI"""
    # Extract text based on file type
    text = await extract_text_from_file(file_path)
    
    if not text or not text.strip():
        return "No text could be extracted from this document. Please ensure the file contains readable text.", ""
    
    # Limit text length for API
    max_length = 3000
    if len(text) > max_length:
        text = text[:max_length] + "..."
    
    # Generate summary
    summary_prompt = f"""Please provide a concise summary of the following academic text in 3-5 sentences. Focus on the main ideas and key takeaways:

{text}"""

    try:
        summary = await generate_gemini_response(summary_prompt)
    except Exception as e:
        logger.error(f"Error generating summary: {e}")
        summary = "Unable to generate summary at this time. Please try again."
    
    # Extract keywords
    keywords_prompt = f"""Extract the key concepts and important keywords from the following text. Return them as a comma-separated list:

{text}"""

    try:
        keywords_response = await generate_gemini_response(keywords_prompt)
        keywords = keywords_response.strip()
    except Exception as e:
        logger.error(f"Error extracting keywords: {e}")
        keywords = ""

    return summary, keywords