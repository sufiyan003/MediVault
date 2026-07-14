import pytesseract
from PIL import Image
from pdf2image import convert_from_bytes
import requests
import io
import os

# --- Configuration (Tesseract-specific, isolated here for easy swapping later) ---
TESSERACT_CMD = os.getenv("TESSERACT_CMD", "tesseract")
POPPLER_PATH = os.getenv("POPPLER_PATH")  # None on Linux — uses system PATH automatically

pytesseract.pytesseract.tesseract_cmd = TESSERACT_CMD


def extract_text_from_file(file_url: str, content_type: str) -> str:
    """
    Downloads a file from the given URL and extracts raw text from it.
    This is the ONLY function the rest of the app should call for OCR.
    Swapping to Google Vision later means rewriting only the inside of this function.
    """
    response = requests.get(file_url)
    response.raise_for_status()
    file_bytes = response.content

    extracted_text = ""

    if content_type == "application/pdf":
        pages = convert_from_bytes(file_bytes, poppler_path=POPPLER_PATH)
        for page_image in pages:
            extracted_text += pytesseract.image_to_string(page_image) + "\n"
    else:
        image = Image.open(io.BytesIO(file_bytes))
        extracted_text = pytesseract.image_to_string(image)

    return extracted_text.strip()