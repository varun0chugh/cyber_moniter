# Production & B2B Sales Guide

## 1. Hosting & Deployment
To sell this as a B2B SaaS, you cannot run it on "localhost". You need cloud hosting.

### Quick Deploy (Docker)
1. **Install Docker** on your server (AWS EC2, DigitalOcean, Azure).
2. **Build**: `docker build -t sentry-ai .`
3. **Run**: `docker run -d -p 80:8000 sentry-ai`

### Domain & SSL (Crucial for Trust)
- **Domain**: Buy a domain (e.g., `sentry-cyber.io`).
- **SSL**: Use Nginx + Certbot to secure with HTTPS. **Do not sell HTTP endpoints.**
- **CORS**: Update `backend/main.py` to only allow your domain, not `["*"]`.

## 2. Security "Hardening"
Before selling, you must:
1. **Change SECRET_KEY**: In `backend/auth.py`, use an environment variable.
2. **Database**: Switch from SQLite to PostgreSQL for reliability.
   - Update `database.py` connection string.
3. **Admin User**: Disable the auto-created "admin/admin123" account in `main.py` or force password change.

## 3. Monetization Features to Add
- **Tenant Isolation**: Add `organization_id` to `LogEntry` so Company A cannot see Company B's logs.
- **Stripe Integration**: Gate the `/login` or account creation behind a payment portal.
- **Email Alerts**: Use SendGrid/AWS SES in `detector.py` to email admins when a High Severity alert triggers.

## 4. Selling Points (Pitch Deck)
- **"Zero-Latency Monitoring"**: We use WebSockets for millisecond updates.
- **"AI-Driven Insights"**: Not just error codes, but AI explanations (Mock LLM -> Real OpenAI API).
- **"Bank-Grade Security"**: JWT Authentication and encrypted passwords.
