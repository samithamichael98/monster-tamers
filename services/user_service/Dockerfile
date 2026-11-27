FROM python:3.13-slim

WORKDIR /app

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

COPY services/user_service ./services/user_service

RUN useradd --create-home appuser \
    && chown -R appuser:appuser /app/services/user_service/certs \
    && chmod 600 /app/services/user_service/certs/user-service.key \
    && chmod 644 /app/services/user_service/certs/user-service.crt \
    && chmod 644 /app/services/user_service/certs/services-ca-bundle.crt

USER appuser

EXPOSE 8001

CMD ["uvicorn", "services.user_service.main:app", "--host", "0.0.0.0", "--port", "8001", "--ssl-certfile", "/app/services/user_service/certs/user-service.crt", "--ssl-keyfile", "/app/services/user_service/certs/user-service.key"]