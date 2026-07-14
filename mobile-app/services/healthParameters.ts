// Master list of health parameters across common disease categories.
// Used by UploadReportScreen for manual/OCR-confirmed value entry.

export interface HealthParameter {
  name: string;
  unit: string;
  category: string;
}

export const HEALTH_PARAMETERS: HealthParameter[] = [
  // Diabetes
  { name: 'Fasting Blood Glucose', unit: 'mg/dL', category: 'Diabetes' },
  { name: 'Random Blood Glucose', unit: 'mg/dL', category: 'Diabetes' },
  { name: 'HbA1c', unit: '%', category: 'Diabetes' },

  // Heart / Cardiovascular
  { name: 'Blood Pressure (Systolic)', unit: 'mmHg', category: 'Heart' },
  { name: 'Blood Pressure (Diastolic)', unit: 'mmHg', category: 'Heart' },
  { name: 'Total Cholesterol', unit: 'mg/dL', category: 'Heart' },
  { name: 'LDL Cholesterol', unit: 'mg/dL', category: 'Heart' },
  { name: 'HDL Cholesterol', unit: 'mg/dL', category: 'Heart' },
  { name: 'Triglycerides', unit: 'mg/dL', category: 'Heart' },
  { name: 'Heart Rate', unit: 'bpm', category: 'Heart' },

  // Kidney
  { name: 'Creatinine', unit: 'mg/dL', category: 'Kidney' },
  { name: 'Urea', unit: 'mg/dL', category: 'Kidney' },
  { name: 'Uric Acid', unit: 'mg/dL', category: 'Kidney' },
  { name: 'eGFR', unit: 'mL/min/1.73m²', category: 'Kidney' },

  // Liver
  { name: 'ALT (SGPT)', unit: 'U/L', category: 'Liver' },
  { name: 'AST (SGOT)', unit: 'U/L', category: 'Liver' },
  { name: 'Bilirubin (Total)', unit: 'mg/dL', category: 'Liver' },
  { name: 'Alkaline Phosphatase', unit: 'U/L', category: 'Liver' },
  { name: 'Albumin', unit: 'g/dL', category: 'Liver' },

  // Thyroid
  { name: 'TSH', unit: 'µIU/mL', category: 'Thyroid' },
  { name: 'T3', unit: 'ng/dL', category: 'Thyroid' },
  { name: 'T4', unit: 'µg/dL', category: 'Thyroid' },

  // Blood / CBC
  { name: 'Hemoglobin', unit: 'g/dL', category: 'Blood' },
  { name: 'WBC Count', unit: '/µL', category: 'Blood' },
  { name: 'RBC Count', unit: 'million/µL', category: 'Blood' },
  { name: 'Platelet Count', unit: '/µL', category: 'Blood' },
  { name: 'Hematocrit', unit: '%', category: 'Blood' },
  { name: 'ESR', unit: 'mm/hr', category: 'Blood' },

  // General / Vitals
  { name: 'Body Temperature', unit: '°F', category: 'General' },
  { name: 'Weight', unit: 'kg', category: 'General' },
  { name: 'BMI', unit: 'kg/m²', category: 'General' },
  { name: 'Oxygen Saturation (SpO2)', unit: '%', category: 'General' },

  // Vitamins / Minerals
  { name: 'Vitamin D', unit: 'ng/mL', category: 'Vitamins' },
  { name: 'Vitamin B12', unit: 'pg/mL', category: 'Vitamins' },
  { name: 'Calcium', unit: 'mg/dL', category: 'Vitamins' },
  { name: 'Iron', unit: 'µg/dL', category: 'Vitamins' },
];