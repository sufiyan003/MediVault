from fastapi import FastAPI
from sqlalchemy import text
from database import engine, Base
import models

Base.metadata.create_all(bind=engine)

app = FastAPI(title="MediVault API")

@app.get("/")
def read_root():
    return {"status": "MediVault backend is running"}

@app.get("/test-db")
def test_db():
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))
        return {"db_connection": "success", "result": result.fetchone()[0]}