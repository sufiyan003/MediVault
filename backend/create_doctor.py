import sys
from database import SessionLocal, Base, engine
import models
from auth_utils import hash_pin

def main():
    if len(sys.argv) != 5:
        print('Usage: python create_doctor.py "Dr Full Name" username pin cardiac|gynae')
        return
    full_name, username, pin, domain = sys.argv[1:]
    if domain not in ("cardiac", "gynae"):
        print("domain must be cardiac or gynae")
        return
    if len(pin) < 6:
        print("PIN must be at least 6 characters")
        return
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        username = username.strip().lower()
        if db.query(models.Doctor).filter(models.Doctor.username == username).first():
            print("Username already exists")
            return
        db.add(models.Doctor(username=username, full_name=full_name, pin_hash=hash_pin(pin), domain=domain))
        db.commit()
        print(f"Created doctor {full_name} ({domain}) with username {username}")
    finally:
        db.close()

if __name__ == "__main__":
    main()