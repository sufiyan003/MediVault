# Trend forecast + general precautions. NOT a diagnosis: no disease names are ever produced.
from datetime import date
from math import sqrt
from insight_utils import _classify_level, _try_parse_float

_GROUP = {
    "Fasting Blood Glucose": "sugar", "Random Blood Glucose": "sugar", "HbA1c": "sugar",
    "Blood Pressure (Systolic)": "bp", "Blood Pressure (Diastolic)": "bp",
    "Total Cholesterol": "lipid", "LDL Cholesterol": "lipid",
    "Triglycerides": "lipid", "Non-HDL Cholesterol": "lipid",
    "HDL Cholesterol": "hdl", "Heart Rate": "hr",
    "Hemoglobin": "hb", "Fetal Heart Rate": "fhr", "TSH": "thyroid",
    "Vitamin D": "vitd", "BMI": "bmi", "Oxygen Saturation (SpO2)": "spo2",
}

_PRECAUTIONS = {
    "sugar": {
        "High": "Limit sugary foods and drinks, prefer whole grains and vegetables, stay physically active and keep follow-up tests on schedule.",
        "Low": "Do not skip meals, keep a quick sugar source handy and note any dizziness or sweating.",
    },
    "bp": {
        "High": "Reduce salt, avoid smoking, manage stress, walk regularly and measure at the same time each day. If you are pregnant and notice a severe headache, swelling of the face or hands, or blurred vision, seek medical care promptly.",
        "Low": "Drink enough water, stand up slowly and avoid sudden changes in position.",
    },
    "lipid": {
        "High": "Prefer less fried and fatty food, add fibre and fresh vegetables, walk regularly and avoid smoking.",
    },
    "hdl": {
        "Low": "Regular walking or exercise and healthy fats such as nuts and fish may help. Avoid smoking.",
    },
    "hr": {
        "High": "Limit caffeine, rest and manage stress. Note if you feel breathless or dizzy.",
        "Low": "Note any dizziness or unusual tiredness and avoid sudden heavy exertion.",
    },
    "hb": {
        "Low": "Include iron-rich foods such as leafy greens, lentils, dates and meat, with a source of vitamin C. Take iron or folic acid only as your doctor has advised, and keep follow-up tests on schedule.",
    },
    "fhr": {
        "Low": "Note any change in your baby's movements. If movements reduce or you feel unwell, contact your doctor or hospital promptly.",
        "High": "Note any change in your baby's movements. If movements reduce or you feel unwell, contact your doctor or hospital promptly.",
    },
    "thyroid": {
        "Low": "Take any prescribed medicine regularly without skipping doses and repeat the test on the date your doctor gave.",
        "High": "Take any prescribed medicine regularly without skipping doses and repeat the test on the date your doctor gave.",
    },
    "vitd": {
        "Low": "Get safe morning sunlight, include eggs, fish and fortified foods, and take supplements only as your doctor has advised.",
    },
    "bmi": {
        "High": "Prefer balanced meals with smaller portions, walk daily and track your weight weekly.",
        "Low": "Eat regular, nutritious meals and keep tracking your weight weekly.",
    },
    "spo2": {
        "Low": "Rest, sit upright and breathe slowly. If you feel breathless or the reading stays low, seek medical attention promptly.",
    },
}

_CRITICAL_SUFFIX = " If you feel unwell, seek medical attention promptly."


def _ordinal(d):
    try:
        return date.fromisoformat(d).toordinal()
    except (TypeError, ValueError):
        return None


def _forecast(points):
    """Linear trend over dates. Returns (low, high, mid) for the next reading, or None."""
    pairs = []
    for p in points:
        x, y = _ordinal(p.recorded_date), _try_parse_float(p.value)
        if x is not None and y is not None:
            pairs.append((x, y))
    if len(pairs) < 3:
        return None
    xs, ys = [a for a, _ in pairs], [b for _, b in pairs]
    n = len(xs)
    if xs[-1] == xs[0]:
        return None
    mx, my = sum(xs) / n, sum(ys) / n
    sxx = sum((x - mx) ** 2 for x in xs)
    if sxx == 0:
        return None
    slope = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sxx
    intercept = my - slope * mx
    gap = max((xs[-1] - xs[0]) / (n - 1), 1)
    mid = intercept + slope * (xs[-1] + gap)
    std = sqrt(sum((y - (intercept + slope * x)) ** 2 for x, y in zip(xs, ys)) / (n - 2)) if n > 2 else 0
    margin = max(std, abs(mid) * 0.03)
    return max(mid - margin, 0), mid + margin, mid


def build_prediction(parameter_name, points, level):
    """Returns (forecast_text, precaution_text); either can be None."""
    result = _forecast(points)
    forecast, pred_level = None, None
    if result:
        low, high, mid = result
        unit = points[-1].unit or ""
        forecast = (f"If the current pattern continues, your next reading may be around "
                    f"{low:.1f} to {high:.1f} {unit}. This is a trend estimate, not a medical result.").replace("  ", " ")
        pred_level = _classify_level(parameter_name, mid)
        if pred_level != level and pred_level != "Normal":
            forecast += f" It may move into the {pred_level} range."

    use_level = level if level != "Normal" else (pred_level or "Normal")
    group = _GROUP.get(parameter_name)
    texts = _PRECAUTIONS.get(group, {}) if group else {}
    precaution = texts.get(use_level) or (texts.get("High") if use_level == "Critical" else None)
    if precaution and use_level == "Critical":
        precaution += _CRITICAL_SUFFIX
    return forecast, precaution