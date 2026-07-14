import re
from datetime import datetime
from health_parameters import HEALTH_PARAMETERS


def _extract_date(text: str) -> str | None:
    """
    Extracts possible report dates and converts them into YYYY-MM-DD format.
    """

    patterns = [
        r'\b(\d{4}-\d{2}-\d{2})\b',              # 2026-06-28
        r'\b(\d{2}[/-]\d{2}[/-]\d{4})\b',        # 28/06/2026 or 28-06-2026
        r'\b(\d{1,2}\s(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s\d{4})\b',
    ]

    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)

        if match:
            date_text = match.group(1)

            formats = [
                "%Y-%m-%d",
                "%d/%m/%Y",
                "%d-%m-%Y",
                "%d %b %Y",
                "%d %B %Y",
            ]

            for fmt in formats:
                try:
                    return datetime.strptime(date_text, fmt).strftime("%Y-%m-%d")
                except ValueError:
                    continue

    return None



def _find_number_near(text: str, start_index: int, window: int = 40) -> str | None:
    snippet = text[start_index:start_index + window]

    match = re.search(r'(?<![a-zA-Z])(\d+\.?\d*)', snippet)

    return match.group(1) if match else None



def _find_whole_word(lowered_text: str, alias: str):

    pattern = r'(?<![a-zA-Z])' + re.escape(alias) + r'(?![a-zA-Z])'

    match = re.search(pattern, lowered_text)

    if match:
        return match.start(), match.end()

    return None



def parse_ocr_text(raw_text: str) -> dict | None:

    if not raw_text:
        return None

    lowered = raw_text.lower()

    best_match = None
    best_match_position = len(lowered)

    # Automatically extract date from OCR
    extracted_date = _extract_date(raw_text)


    for param in HEALTH_PARAMETERS:

        for alias in sorted(param["aliases"], key=len, reverse=True):

            found = _find_whole_word(lowered, alias)

            if found is None:
                continue


            position, end_position = found


            if position < best_match_position:

                value = _find_number_near(raw_text, end_position)


                if value:

                    best_match = {
                        "parameter_name": param["name"],
                        "extracted_value": value,
                        "extracted_unit": param["unit"],

                        # Auto filled date
                        "recorded_date": extracted_date
                    }

                    best_match_position = position


    return best_match