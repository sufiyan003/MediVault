import re
from datetime import datetime
from health_parameters import HEALTH_PARAMETERS


def _extract_date(text: str) -> str | None:
    """
    Detect date from OCR text in different formats
    and convert it into YYYY-MM-DD format.
    """

    patterns = [
        # 2026-06-28 | 2026/06/28 | 2026.06.28
        r'\b\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\b',

        # 28-06-2026 | 28/06/2026 | 28.06.2026
        r'\b\d{1,2}[-/.]\d{1,2}[-/.]\d{4}\b',

        # 28-06-26 | 28/06/26
        r'\b\d{1,2}[-/.]\d{1,2}[-/.]\d{2}\b',

        # 28 Jun 2026 | 28 June 2026
        r'\b\d{1,2}\s[A-Za-z]{3,9}\s\d{4}\b',

        # June 28 2026 | June 28, 2026
        r'\b[A-Za-z]{3,9}\s\d{1,2},?\s\d{4}\b',

        # 2026 June 28
        r'\b\d{4}\s[A-Za-z]{3,9}\s\d{1,2}\b',
    ]


    formats = [
        "%Y-%m-%d",
        "%Y/%m/%d",
        "%Y.%m.%d",

        "%d-%m-%Y",
        "%d/%m/%Y",
        "%d.%m.%Y",

        "%d-%m-%y",
        "%d/%m/%y",
        "%d.%m.%y",

        "%d %b %Y",
        "%d %B %Y",

        "%B %d %Y",
        "%B %d, %Y",

        "%Y %B %d",
    ]


    for pattern in patterns:

        match = re.search(pattern, text, re.IGNORECASE)

        if match:

            date_text = match.group(0)

            for fmt in formats:

                try:
                    return datetime.strptime(
                        date_text,
                        fmt
                    ).strftime("%Y-%m-%d")

                except ValueError:
                    continue


    return None



def _find_number_near(
        text: str,
        start_index: int,
        window: int = 40
    ) -> str | None:

    snippet = text[start_index:start_index + window]

    match = re.search(
        r'(?<![a-zA-Z])(\d+\.?\d*)',
        snippet
    )

    return match.group(1) if match else None



def _find_whole_word(
        lowered_text: str,
        alias: str
    ):

    pattern = (
        r'(?<![a-zA-Z])'
        + re.escape(alias)
        + r'(?![a-zA-Z])'
    )

    match = re.search(
        pattern,
        lowered_text
    )

    if match:
        return match.start(), match.end()

    return None



def parse_ocr_text(raw_text: str) -> list[dict]:

    if not raw_text:
        return []


    lowered = raw_text.lower()


    # Extract date once
    extracted_date = _extract_date(raw_text)


    matches = []
    matched_param_names = set()  # avoid duplicate matches for the same parameter

    for param in HEALTH_PARAMETERS:

        if param["name"] in matched_param_names:
            continue

        for alias in sorted(
            param["aliases"],
            key=len,
            reverse=True
        ):

            found = _find_whole_word(
                lowered,
                alias
            )

            if found is None:
                continue

            position, end_position = found

            value = _find_number_near(
                raw_text,
                end_position
            )

            if value:

                matches.append({
                    "parameter_name": param["name"],
                    "extracted_value": value,
                    "extracted_unit": param["unit"],
                    "recorded_date": extracted_date,
                })

                matched_param_names.add(param["name"])
                break  # stop checking other aliases for this param, already matched

    # Sort matches by where they appear in the text (keeps report order, feels natural)
    return matches