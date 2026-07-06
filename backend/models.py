from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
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