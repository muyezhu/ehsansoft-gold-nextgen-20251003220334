FROM python:3.10 as requirements-stage

WORKDIR /tmp

RUN pip install poetry

COPY ./pyproject.toml ./poetry.lock* /tmp/

RUN poetry export -f requirements.txt --output requirements.txt --without-hashes

FROM python:3.10-alpine

WORKDIR /app

RUN apk update \
    && apk add --virtual build-deps build-base \
    && apk add --no-cache libffi-dev \
    && pip install --upgrade pip \
    && python --version \
    && adduser -D -h /app appuser

ENV NODE_ENV=production

COPY --from=requirements-stage /tmp/requirements.txt /app/requirements.txt

RUN pip install --no-cache-dir --upgrade -r /app/requirements.txt

COPY --chown=appuser:appuser . /app

USER appuser

EXPOSE 80

ENV PYTHONPATH=/app

CMD ["python", "manage.py", "run-prod-server"]

