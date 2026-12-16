import sys
from database import SessionLocal
import models
from auth_utils import hash_pin

def main():
    if len(sys.argv) != 3:
        print("Usage: python reset_doctor_pin.py username new_pin")
        return
    username, pin = sys.argv[1].strip().lower(), sys.argv[2]
    if len(pin) < 6:
        print("PIN must be at least 6 characters")
        return
    db = SessionLocal()
    try:
        doctor = db.query(models.Doctor).filter(models.Doctor.username == username).first()
        if not doctor:
            print("No such doctor")
            return
        doctor.pin_hash = hash_pin(pin)
        db.commit()
        print(f"PIN updated for {doctor.full_name}")
    finally:
        db.close()

if __name__ == "__main__":
    main()