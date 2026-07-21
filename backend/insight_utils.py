# Rule-based health trend observation module.
# This module does NOT diagnose any disease. It only:
#   - compares recent readings to general public reference ranges
#   - detects trend direction across 1, 2, or 3+ readings
#   - returns a plain-language observation with a Low/Medium/High level
# It never outputs a disease name or medical diagnosis.

DISCLAIMER = "This is not a medical diagnosis. Consult a healthcare professional."

# General, publicly known reference ranges (not patient-specific medical advice).
# Keyed to the EXACT parameter_name values used in health_parameters.py, since that's
# what gets saved on verified reports. Add more entries here as needed — no other
# code needs to change to support a new parameter's range.
REFERENCE_RANGES = {
    "Fasting Blood Glucose": {"normal_max": 99, "elevated_max": 125},   # mg/dL
    "Random Blood Glucose": {"normal_max": 140, "elevated_max": 199},  # mg/dL
    "Total Cholesterol": {"normal_max": 199, "elevated_max": 239},     # mg/dL
    "LDL Cholesterol": {"normal_max": 99, "elevated_max": 159},        # mg/dL
    "Triglycerides": {"normal_max": 149, "elevated_max": 199},         # mg/dL
}


def _try_parse_float(value):
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _get_value(point):
    return point.value if hasattr(point, "value") else point["value"]


def _percent_change(first_value: float, last_value: float) -> float | None:
    if first_value in (None, 0) or last_value is None:
        return None
    return ((last_value - first_value) / first_value) * 100


def _classify_level(parameter_name: str, latest_value: float | None) -> str:
    ranges = REFERENCE_RANGES.get(parameter_name)
    if latest_value is None or not ranges:
        return "Low"
    if latest_value > ranges["elevated_max"]:
        return "High"
    if latest_value > ranges["normal_max"]:
        return "Medium"
    return "Low"


def _detect_trend_direction(values: list) -> str:
    """
    values: list of floats, chronologically ordered (oldest first), length >= 3.
    Returns 'increasing', 'decreasing', or 'fluctuating' based on the direction
    of each consecutive step, not just the first-vs-last comparison.
    """
    diffs = [values[i + 1] - values[i] for i in range(len(values) - 1)]
    if all(d >= 0 for d in diffs) and any(d > 0 for d in diffs):
        return "increasing"
    if all(d <= 0 for d in diffs) and any(d < 0 for d in diffs):
        return "decreasing"
    return "fluctuating"


def analyze_parameter_trend(parameter_name: str, data_points: list) -> dict:
    """
    data_points: list of objects/dicts with `.value`/['value'] and `.recorded_date`,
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

    values = [_try_parse_float(_get_value(p)) for p in data_points]
    latest_value = values[-1]
    count = len(data_points)

    level = _classify_level(parameter_name, latest_value)

    # --- Case 1: only one report ---
    if count == 1:
        message = f"Not enough historical data for {parameter_name}. Upload another report to see a trend."
        return {
            "parameter_name": parameter_name,
            "observation_level": level,
            "message": message,
            "data_points_analyzed": count,
        }

    # --- Case 2: exactly two reports — simple previous-vs-current comparison ---
    if count == 2:
        first_value, second_value = values[0], values[1]
        if first_value is not None and second_value is not None:
            change = _percent_change(first_value, second_value)
            if change is not None and change > 5:
                message = f"{parameter_name} has increased by {change:.1f}% compared to your previous reading. This trend suggests continued monitoring."
                if level == "Low":
                    level = "Medium"
            elif change is not None and change < -5:
                message = f"{parameter_name} has decreased by {abs(change):.1f}% compared to your previous reading."
            else:
                message = f"{parameter_name} has remained stable compared to your previous reading."
        else:
            message = f"{parameter_name} reading recorded, but a comparison could not be calculated."
        return {
            "parameter_name": parameter_name,
            "observation_level": level,
            "message": message,
            "data_points_analyzed": count,
        }

    # --- Case 3: three or more reports — full trend detection ---
    valid_values = [v for v in values if v is not None]
    if len(valid_values) < 2:
        message = f"{parameter_name} readings recorded, but a trend could not be calculated."
        return {
            "parameter_name": parameter_name,
            "observation_level": level,
            "message": message,
            "data_points_analyzed": count,
        }

    direction = _detect_trend_direction(valid_values)
    change = _percent_change(valid_values[0], valid_values[-1])
    change_text = f" (overall change of {change:+.1f}% from first to most recent reading)" if change is not None else ""

    if direction == "increasing":
        message = f"{parameter_name} has shown a gradual increasing trend over previous reports{change_text}. Continue monitoring future reports."
        if level == "Low":
            level = "Medium"
    elif direction == "decreasing":
        message = f"{parameter_name} has shown a gradual decreasing trend over previous reports{change_text}."
    else:
        message = f"{parameter_name} readings have been fluctuating over recent reports, with no consistent increasing or decreasing pattern{change_text}."

    if level == "High":
        message += " This reading is notably above the general reference range."

    return {
        "parameter_name": parameter_name,
        "observation_level": level,
        "message": message,
        "data_points_analyzed": count,
    }