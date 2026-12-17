from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, UniqueConstraint
from sqlalchemy.sql import func
from database import Base

class Patient(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)
    cnic = Column(String(15), unique=True, index=True, nullable=False)
    full_name = Column(String(100), nullable=False)
    pin_hash = Column(String(255), nullable=False)
    phone_number = Column(String(20), nullable=True)
    date_of_birth = Column(String(10), nullable=True)  # stored as YYYY-MM-DD
    gender = Column(String(10), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class HealthLog(Base):
    __tablename__ = "health_logs"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    log_type = Column(String(20), nullable=False)  # "medication" or "appointment"

    # Medication fields (nullable, used only when log_type = "medication")
    medicine_name = Column(String(100), nullable=True)
    dosage = Column(String(50), nullable=True)

    # Appointment fields (nullable, used only when log_type = "appointment")
    doctor_name = Column(String(100), nullable=True)
    appointment_date = Column(String(10), nullable=True)  # YYYY-MM-DD

    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class MedicalReport(Base):
    __tablename__ = "medical_reports"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    file_url = Column(String(500), nullable=False)
    original_filename = Column(String(255), nullable=False)

    ocr_raw_text = Column(Text, nullable=True)          # raw text Vision API extracted
    ocr_status = Column(String(20), default="pending")  # pending, processed, failed

    # Extracted + patient-verified structured values (kept simple for MVP)
    extracted_value = Column(String(50), nullable=True)   # e.g. "120"
    extracted_unit = Column(String(20), nullable=True)    # e.g. "mg/dL"
    parameter_name = Column(String(50), nullable=True)    # e.g. "Blood Glucose"
    recorded_date = Column(String(10), nullable=True)      # YYYY-MM-DD, patient-set or from report

    is_verified = Column(Integer, default=0)  # 0 = not yet reviewed by patient, 1 = confirmed
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    report_category = Column(String(50), default="Lab Report")

class DoctorAccessSession(Base):
    __tablename__ = "doctor_access_sessions"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    otp_code = Column(String(6), nullable=False)
    is_used = Column(Integer, default=0)  # 0 = not used, 1 = used to log in
    session_token = Column(String(255), nullable=True)  # set once doctor verifies OTP
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Prescription(Base):
    __tablename__ = "prescriptions"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    doctor_name = Column(String(150), nullable=False)
    medicines = Column(Text, nullable=False)
    dosage = Column(Text, nullable=True)
    instructions = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)
    prescription_date = Column(String(10), nullable=False)  # YYYY-MM-DD
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Doctor(Base):
    __tablename__ = "doctors"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    full_name = Column(String(150), nullable=False)
    pin_hash = Column(String(255), nullable=False)
    domain = Column(String(20), nullable=False)  # "cardiac" or "gynae"
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class DoctorPatient(Base):
    __tablename__ = "doctor_patients"
    __table_args__ = (UniqueConstraint("doctor_id", "patient_id"),)

    id = Column(Integer, primary_key=True, index=True)
    doctor_id = Column(Integer, ForeignKey("doctors.id"), nullable=False, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class PregnancyProfile(Base):
    __tablename__ = "pregnancy_profiles"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), unique=True, nullable=False, index=True)
    lmp = Column(String(10), nullable=False)  # last menstrual period, YYYY-MM-DD
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())