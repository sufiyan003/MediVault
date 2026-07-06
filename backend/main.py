from fastapi import FastAPI

app = FastAPI(title="MediVault API")

@app.get("/")
def read_root():
    return {"status": "MediVault backend is running"}