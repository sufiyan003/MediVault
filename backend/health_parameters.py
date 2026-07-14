# Mirrors mobile-app/services/healthParameters.ts — keep names/units in sync manually.
# Each entry includes common real-world aliases/abbreviations that OCR text is likely
# to contain, since lab reports rarely use the exact formal parameter name.

HEALTH_PARAMETERS = [
    # Diabetes
    {"name": "Fasting Blood Glucose", "unit": "mg/dL", "category": "Diabetes",
     "aliases": ["fasting blood glucose", "fbs", "fasting glucose", "blood sugar fasting", "glucose fasting"]},
    {"name": "Random Blood Glucose", "unit": "mg/dL", "category": "Diabetes",
     "aliases": ["random blood glucose", "rbs", "random glucose", "blood sugar random"]},
    {"name": "HbA1c", "unit": "%", "category": "Diabetes",
     "aliases": ["hba1c", "a1c", "glycated hemoglobin", "glycated haemoglobin"]},

    # Heart / Cardiovascular
    {"name": "Blood Pressure (Systolic)", "unit": "mmHg", "category": "Heart",
     "aliases": ["systolic", "blood pressure systolic", "bp systolic"]},
    {"name": "Blood Pressure (Diastolic)", "unit": "mmHg", "category": "Heart",
     "aliases": ["diastolic", "blood pressure diastolic", "bp diastolic"]},
    {"name": "Total Cholesterol", "unit": "mg/dL", "category": "Heart",
     "aliases": ["total cholesterol", "cholesterol total", "cholesterol"]},
    {"name": "LDL Cholesterol", "unit": "mg/dL", "category": "Heart",
     "aliases": ["ldl cholesterol", "ldl", "low density lipoprotein"]},
    {"name": "HDL Cholesterol", "unit": "mg/dL", "category": "Heart",
     "aliases": ["hdl cholesterol", "hdl", "high density lipoprotein"]},
    {"name": "Triglycerides", "unit": "mg/dL", "category": "Heart",
     "aliases": ["triglycerides", "tg"]},
    {"name": "Heart Rate", "unit": "bpm", "category": "Heart",
     "aliases": ["heart rate", "pulse", "pulse rate"]},

    # Kidney
    {"name": "Creatinine", "unit": "mg/dL", "category": "Kidney",
     "aliases": ["creatinine", "serum creatinine"]},
    {"name": "Urea", "unit": "mg/dL", "category": "Kidney",
     "aliases": ["urea", "blood urea", "bun"]},
    {"name": "Uric Acid", "unit": "mg/dL", "category": "Kidney",
     "aliases": ["uric acid"]},
    {"name": "eGFR", "unit": "mL/min/1.73m²", "category": "Kidney",
     "aliases": ["egfr", "estimated gfr", "glomerular filtration rate"]},

    # Liver
    {"name": "ALT (SGPT)", "unit": "U/L", "category": "Liver",
     "aliases": ["alt", "sgpt", "alanine aminotransferase"]},
    {"name": "AST (SGOT)", "unit": "U/L", "category": "Liver",
     "aliases": ["ast", "sgot", "aspartate aminotransferase"]},
    {"name": "Bilirubin (Total)", "unit": "mg/dL", "category": "Liver",
     "aliases": ["bilirubin total", "total bilirubin", "bilirubin"]},
    {"name": "Alkaline Phosphatase", "unit": "U/L", "category": "Liver",
     "aliases": ["alkaline phosphatase", "alp"]},
    {"name": "Albumin", "unit": "g/dL", "category": "Liver",
     "aliases": ["albumin", "serum albumin"]},

    # Thyroid
    {"name": "TSH", "unit": "µIU/mL", "category": "Thyroid",
     "aliases": ["tsh", "thyroid stimulating hormone"]},
    {"name": "T3", "unit": "ng/dL", "category": "Thyroid",
     "aliases": ["t3", "triiodothyronine"]},
    {"name": "T4", "unit": "µg/dL", "category": "Thyroid",
     "aliases": ["t4", "thyroxine"]},

    # Blood / CBC
    {"name": "Hemoglobin", "unit": "g/dL", "category": "Blood",
     "aliases": ["hemoglobin", "haemoglobin", "hb"]},
    {"name": "WBC Count", "unit": "/µL", "category": "Blood",
     "aliases": ["wbc", "wbc count", "white blood cell", "white blood cells", "tlc"]},
    {"name": "RBC Count", "unit": "million/µL", "category": "Blood",
     "aliases": ["rbc", "rbc count", "red blood cell", "red blood cells"]},
    {"name": "Platelet Count", "unit": "/µL", "category": "Blood",
     "aliases": ["platelet count", "platelets", "plt"]},
    {"name": "Hematocrit", "unit": "%", "category": "Blood",
     "aliases": ["hematocrit", "haematocrit", "hct", "pcv"]},
    {"name": "ESR", "unit": "mm/hr", "category": "Blood",
     "aliases": ["esr", "erythrocyte sedimentation rate"]},

    # General / Vitals
    {"name": "Body Temperature", "unit": "°F", "category": "General",
     "aliases": ["body temperature", "temperature", "temp"]},
    {"name": "Weight", "unit": "kg", "category": "General",
     "aliases": ["weight", "body weight"]},
    {"name": "BMI", "unit": "kg/m²", "category": "General",
     "aliases": ["bmi", "body mass index"]},
    {"name": "Oxygen Saturation (SpO2)", "unit": "%", "category": "General",
     "aliases": ["spo2", "oxygen saturation", "o2 saturation"]},

    # Vitamins / Minerals
    {"name": "Vitamin D", "unit": "ng/mL", "category": "Vitamins",
     "aliases": ["vitamin d", "25-oh vitamin d", "vit d"]},
    {"name": "Vitamin B12", "unit": "pg/mL", "category": "Vitamins",
     "aliases": ["vitamin b12", "vit b12", "b12", "cobalamin"]},
    {"name": "Calcium", "unit": "mg/dL", "category": "Vitamins",
     "aliases": ["calcium", "serum calcium", "ca"]},
    {"name": "Iron", "unit": "µg/dL", "category": "Vitamins",
     "aliases": ["iron", "serum iron"]},
]