# Simple rule-based health trend observation module.
# This module does NOT diagnose any disease. It only:
#   - compares recent readings to general public reference ranges
#   - detects whether a trend is increasing/decreasing/stable
#   - returns a plain-language observation with a Low/Medium/High level
# It never outputs a disease name or medical diagnosis.

DISCLAIMER = "This is not a medical diagnosis. Consult a healthcare professional."

# General, publicly known reference ranges (not patient-specific medical advice).
# Used only to categorize a number into Low/Medium/High for observational purposes.
REFERENCE_RANGES = {
    "Blood Glucose": {"normal_max": 99, "elevated_max": 125},  # mg/dL, fasting reference
    "Cholesterol": {"normal_max": 199, "elevated_max": 239},   # mg/dL, total cholesterol reference
}


def _try_parse_float(value: str):
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def analyze_parameter_trend(parameter_name: str, data_points: list) -> dict:
    """
    data_points: list of objects/dicts with `.value` (or ['value']) and `.recorded_date`,
    already sorted chronologically (oldest first).
    Returns a dict: { parameter_name, observation_level, message, data_points_analyzed }
    """
    if not data_points:
        return {
            "parameter_name": parameter_name,
            "observation_level": "Low",
            "message": f"No verified readings yet for {parameter_name}.",
            "data_points_analyzed": 0,
        }

    def get_value(point):
        return point.value if hasattr(point, "value") else point["value"]

    latest_value = _try_parse_float(get_value(data_points[-1]))
    first_value = _try_parse_float(get_value(data_points[0]))

    # --- Step 1: trend direction (only meaningful with 2+ readings) ---
    trend_direction = "stable"
    if len(data_points) >= 2 and latest_value is not None and first_value not in (None, 0):
        percent_change = ((latest_value - first_value) / first_value) * 100
        if percent_change > 10:
            trend_direction = "increasing"
        elif percent_change < -10:
            trend_direction = "decreasing"

    # --- Step 2: reference-range categorization (only for known parameters) ---
    level = "Low"
    ranges = REFERENCE_RANGES.get(parameter_name)
    if latest_value is not None and ranges:
        if latest_value > ranges["elevated_max"]:
            level = "High"
        elif latest_value > ranges["normal_max"]:
            level = "Medium"
        else:
            level = "Low"

    # --- Step 3: build a plain observational message (never a diagnosis) ---
    if len(data_points) < 2:
        message = f"Only one verified reading so far for {parameter_name}. More readings will help show a trend."
    elif trend_direction == "increasing":
        message = f"Your {parameter_name} trend has increased over recent readings. Consider consulting your doctor."
        if level == "Low":
            level = "Medium"  # an upward trend bumps the level even if the raw value looks normal
    elif trend_direction == "decreasing":
        message = f"Your {parameter_name} trend has decreased over recent readings."
    else:
        message = f"Your {parameter_name} readings have remained stable over recent readings."

    if level == "High":
        message += " This reading is notably above the general reference range."

    return {
        "parameter_name": parameter_name,
        "observation_level": level,
        "message": message,
        "data_points_analyzed": len(data_points),
    }