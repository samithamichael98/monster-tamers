FROM python:3.13-slim

WORKDIR /app

COPY requirements.txt .

RUN pip install --no-cache-dir -r requirements.txt

COPY gateway ./gateway

RUN useradd --create-home appuser \
    && chown -R appuser:appuser /app/gateway/certs \
    && chmod 600 /app/gateway/certs/gateway.key \
    && chmod 644 /app/gateway/certs/gateway.crt

USER appuser

EXPOSE 8000

CMD ["uvicorn", "gateway.main:app", "--host", "0.0.0.0", "--port", "8000", "--ssl-certfile", "/app/gateway/certs/gateway.crt", "--ssl-keyfile", "/app/gateway/certs/gateway.key"]