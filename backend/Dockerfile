FROM python:3.13-slim

# Install system-level dependencies: Tesseract OCR and Poppler (for PDF-to-image conversion)
RUN apt-get update && apt-get install -y \
    tesseract-ocr \
    poppler-utils \
    && rm -rf /var/lib/apt/lists/*

# Set the working directory inside the container
WORKDIR /app

# Copy dependency list first (Docker caches this layer if requirements.txt doesn't change)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of your backend code
COPY . .

# Render provides the PORT environment variable at runtime
ENV PORT=8000
EXPOSE 8000

# Start the server
CMD uvicorn main:app --host 0.0.0.0 --port $PORT