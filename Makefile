.PHONY: help install-backend install-frontend run-backend run-frontend migrate

help:
	@echo "Available commands:"
	@echo "  install-backend   Install Python dependencies"
	@echo "  install-frontend  Install Node dependencies"
	@echo "  run-backend       Run FastAPI backend"
	@echo "  run-frontend      Run React frontend"
	@echo "  migrate           Run database migrations"

install-backend:
	cd backend && pip install -r requirements.txt

install-frontend:
	cd frontend && npm install

run-backend:
	cd backend && uvicorn app.main:app --reload

run-frontend:
	cd frontend && npm start

migrate:
	cd backend && alembic upgrade head