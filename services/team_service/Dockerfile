FROM python:3.13-slim

WORKDIR /app

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

COPY services/ ./services/

RUN useradd --create-home appuser \
    && chown -R appuser:appuser /app/services/team_service/certs \
    && chmod 600 /app/services/team_service/certs/team-service.key \
    && chmod 644 /app/services/team_service/certs/team-service.crt

USER appuser

EXPOSE 8003

CMD ["uvicorn", "services.team_service.main:app", "--host", "0.0.0.0", "--port", "8003", "--ssl-certfile", "/app/services/team_service/certs/team-service.crt", "--ssl-keyfile", "/app/services/team_service/certs/team-service.key"]