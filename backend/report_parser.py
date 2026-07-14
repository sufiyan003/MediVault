import re
from health_parameters import HEALTH_PARAMETERS


def _find_number_near(text: str, start_index: int, window: int = 40) -> str | None:
    """
    Looks in a window of characters right after a matched alias for the first
    number that looks like a lab result (integer or decimal).
    """
    snippet = text[start_index:start_index + window]
    match = re.search(r'(?<![a-zA-Z])(\d+\.?\d*)', snippet)
    return match.group(1) if match else None


def _find_whole_word(lowered_text: str, alias: str):
    """
    Finds an alias only when it appears as a standalone word (or word-like token),
    not buried inside another word. E.g. "ca" must not match inside "care".
    Returns (start_index, end_index) or None if no whole-word match is found.
    """
    pattern = r'(?<![a-zA-Z])' + re.escape(alias) + r'(?![a-zA-Z])'
    match = re.search(pattern, lowered_text)
    if match:
        return match.start(), match.end()
    return None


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
    best_match_position = len(lowered)

    for param in HEALTH_PARAMETERS:
        # Check longer aliases first so a specific phrase wins over a short abbreviation
        # that might also technically appear (e.g. prefer "fasting blood glucose" over "fbs").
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
                    }
                    best_match_position = position

    return best_match