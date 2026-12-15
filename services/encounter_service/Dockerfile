FROM python:3.13-slim

WORKDIR /app

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

COPY services/ ./services/

RUN useradd --create-home appuser \
    && chown -R appuser:appuser /app/services/encounter_service/certs \
    && chmod 600 /app/services/encounter_service/certs/encounter-service.key \
    && chmod 644 /app/services/encounter_service/certs/encounter-service.crt

USER appuser

EXPOSE 8004

CMD ["uvicorn", "services.encounter_service.main:app", "--host", "0.0.0.0", "--port", "8004", "--ssl-certfile", "/app/services/encounter_service/certs/encounter-service.crt", "--ssl-keyfile", "/app/services/encounter_service/certs/encounter-service.key"]