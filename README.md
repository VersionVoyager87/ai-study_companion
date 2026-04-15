# AI-Powered Study Companion

A web application that uses AI (Gemini) to help students optimize their study habits, manage schedules, and improve academic productivity.

## Features
- Personalized study schedule generation using machine learning
- Document summarization and key concept extraction with Gemini
- Productivity tracking and analytics
- Calendar synchronization with Google Calendar
- Optional Canvas LMS integration

## Tech Stack
- Frontend: React.js, Tailwind CSS, Chart.js
- Backend: Python FastAPI
- Database: PostgreSQL
- AI: Google Gemini API
- Deployment: Vercel (frontend), Render (backend)

## Setup
1. Clone repository
2. Copy `.env.example` to `.env` and fill in your API keys
3. Run `docker-compose up -d` to start PostgreSQL
4. Run `make install-backend install-frontend`
5. Run `make migrate` to setup database
6. Run `make run-backend` and `make run-frontend`