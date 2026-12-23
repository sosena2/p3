FROM python:3.12-slim AS base

ENV PYTHONUNBUFFERED=1
WORKDIR /service

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app


# Test image: includes development dependencies and tests.
FROM base AS test

COPY requirements-dev.txt .
RUN pip install --no-cache-dir -r requirements-dev.txt

COPY tests ./tests

CMD ["python", "-m", "pytest", "-v"]


# Production image: remains the default build target.
FROM base AS production

RUN useradd --create-home appuser
USER appuser

CMD ["python", "-m", "app.consumer"]