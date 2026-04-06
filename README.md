# WOS - Warehouse Optimization System

## 🚀 Overview

**Not a warehouse management system, but an AI-powered decision engine** that optimizes warehouse operations in real time.

This cloud-based platform acts as an intelligent layer on top of existing warehouse systems, transforming raw operational data into actionable insights and task recommendations.

## 💡 Key Features

- **AI-Driven Task Assignment** - Automatically assign orders to optimal workers based on proximity, skills, and workload
- **Real-Time Route Optimization** - Generate efficient picking paths using TSP solvers and warehouse constraints
- **Intelligent Prioritization** - Score orders by due date, customer tier, and business value
- **Multi-Tenant SaaS** - Scale to serve multiple warehouses with isolated data
- **Seamless Integration** - Connect with existing WMS systems (SAP, Manhattan, NetSuite, or generic REST APIs)

## 🏗️ Architecture

```
Ingestion Layer → Optimization Engine → Presentation Layer
       ↓                    ↓                   ↓
   PostgreSQL          AI/ML Algorithms     Dashboard
   TimescaleDB         Task Assignment      Mobile App
   Redis Cache         Route Optimization   Webhooks
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for complete system design.

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI, Python 3.12 |
| Database | PostgreSQL + TimescaleDB |
| Cache | Redis |
| Queue | Celery + RabbitMQ |
| Frontend | Next.js 15 + React |
| Real-time | Socket.io |
| AI/ML | scikit-learn, OR-Tools |
| Infrastructure | Docker, Kubernetes |

## 📦 Quick Start

```bash
# Clone the repository
git clone <repo-url>
cd pbl

# Install backend dependencies
cd backend
poetry install

# Install frontend dependencies
cd ../frontend
npm install

# Start services (with Docker)
docker-compose up -d

# Or run locally
# Backend: uvicorn backend.main:app --reload
# Frontend: npm run dev
```

## 📚 Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) - Complete system architecture
- [API.md](docs/API.md) - API documentation (coming soon)
- [DEPLOYMENT.md](docs/DEPLOYMENT.md) - Deployment guide (coming soon)

## 🎯 MVP Scope

1. Order ingestion from external systems
2. Worker status tracking
3. Basic task assignment algorithm
4. Real-time dashboard with live updates
5. Analytics on throughput and efficiency

## 🤝 Contributing

This is a project for the [hackathon/event name]. Contributions welcome!

## 📄 License

MIT License - see LICENSE for details.
