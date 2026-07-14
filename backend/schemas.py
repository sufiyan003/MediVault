from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List

class PatientRegister(BaseModel):
    cnic: str = Field(..., min_length=13, max_length=15, description="13-digit CNIC, no dashes")
    full_name: str = Field(..., min_length=2, max_length=100)
    pin: str = Field(..., min_length=4, max_length=6, description="4-6 digit PIN")
    phone_number: Optional[str] = None
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None

class PatientResponse(BaseModel):
    id: int
    cnic: str
    full_name: str
    phone_number: Optional[str] = None
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    created_at: datetime

class PatientLogin(BaseModel):
    cnic: str
    pin: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"    

class HealthLogCreate(BaseModel):
    log_type: str = Field(..., pattern="^(medication|appointment)$")
    medicine_name: Optional[str] = None
    dosage: Optional[str] = None
    doctor_name: Optional[str] = None
    appointment_date: Optional[str] = None
    notes: Optional[str] = None

class HealthLogResponse(BaseModel):
    id: int
    patient_id: int
    log_type: str
    medicine_name: Optional[str] = None
    dosage: Optional[str] = None
    doctor_name: Optional[str] = None
    appointment_date: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime    

class MedicalReportResponse(BaseModel):
    id: int
    patient_id: int
    file_url: str
    original_filename: str
    ocr_raw_text: Optional[str] = None
    ocr_status: str
    extracted_value: Optional[str] = None
    extracted_unit: Optional[str] = None
    parameter_name: Optional[str] = None
    recorded_date: Optional[str] = None
    is_verified: int
    created_at: datetime    

class ReportVerify(BaseModel):
    parameter_name: str = Field(..., min_length=1, max_length=50, description="e.g. Blood Glucose, Blood Pressure, Cholesterol")
    extracted_value: str = Field(..., min_length=1, max_length=50)
    extracted_unit: Optional[str] = None
    recorded_date: str = Field(..., description="YYYY-MM-DD")

class TrendPoint(BaseModel):
    value: str
    unit: Optional[str] = None
    recorded_date: str
    report_id: int

class TrendGroup(BaseModel):
    parameter_name: str
    data_points: List[TrendPoint]

class OTPGenerateResponse(BaseModel):
    otp_code: str
    expires_in_minutes: int

class DoctorLoginRequest(BaseModel):
    cnic: str
    otp_code: str

class DoctorSessionResponse(BaseModel):
    session_token: str
    patient_name: str
    expires_in_minutes: int

class DoctorPatientView(BaseModel):
    patient_name: str
    cnic: str
    date_of_birth: Optional[str] = None
    gender: Optional[str] = None
    health_logs: List[HealthLogResponse]
    health_trends: List[TrendGroup]

class HealthInsight(BaseModel):
    parameter_name: str
    observation_level: str
    message: str
    data_points_analyzed: int

class HealthInsightsResponse(BaseModel):
    insights: List[HealthInsight]
    disclaimer: str

    class Config:
        from_attributes = True