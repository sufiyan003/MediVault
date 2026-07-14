import re
from health_parameters import HEALTH_PARAMETERS


def _find_number_near(text: str, start_index: int, window: int = 40) -> str | None:
    """
    Looks in a window of characters right after a matched alias for the first
    number that looks like a lab result (integer or decimal).
    """
    snippet = text[start_index:start_index + window]
    # Matches numbers like 118, 118.5, 7.2 — skips numbers glued to words (e.g. "1.73" in eGFR unit)
    match = re.search(r'(?<![a-zA-Z])(\d+\.?\d*)', snippet)
    return match.group(1) if match else None


def parse_ocr_text(raw_text: str) -> dict | None:
    """
    Scans raw OCR text for the first recognizable health parameter and its value.
    Returns a dict with parameter_name, extracted_value, extracted_unit if found,
    or None if nothing matched. This is a best-effort suggestion only — the patient
    still confirms or corrects it before anything is saved.
    """
    if not raw_text:
        return None

    lowered = raw_text.lower()

    best_match = None
    best_match_position = len(lowered)  # prefer earliest match in the document

    for param in HEALTH_PARAMETERS:
        for alias in param["aliases"]:
            position = lowered.find(alias)
            if position != -1 and position < best_match_position:
                value = _find_number_near(raw_text, position + len(alias))
                if value:
                    best_match = {
                        "parameter_name": param["name"],
                        "extracted_value": value,
                        "extracted_unit": param["unit"],
                    }
                    best_match_position = position

    return best_match