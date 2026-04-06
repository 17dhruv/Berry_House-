# WOS Platform - Complete Architecture Plan

## System Overview
An AI-powered decision layer that sits on top of existing warehouse systems, providing real-time optimization recommendations.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              WOS PLATFORM (HYBRID)                          │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                      NODE.JS API LAYER                              │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │   │
│  │  │ REST API     │  │ WebSocket    │  │ Connectors   │              │   │
│  │  │ (Fastify)    │  │ (Socket.io)  │  │ (WMS Sync)   │              │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘              │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                              │                     │                         │
│                              ▼                     ▼                         │
│  ┌─────────────────────────────────┐   ┌─────────────────────────────────┐  │
│  │        PYTHON AI SERVICE        │   │        STORAGE & CACHE          │  │
│  │  ┌───────────────────────────┐ │   │  ┌──────────┐  ┌──────────────┐ │  │
│  │  │ Task Assignment AI       │ │   │  │PostgreSQL│  │   Redis     │ │  │
│  │  │ Route Optimization AI    │ │◄─┼──┤+Timescale│  │   (Queue)   │ │  │
│  │  │ Priority Scoring AI      │ │   │  │   DB     │  │             │ │  │
│  │  └───────────────────────────┘ │   │  └──────────┘  └──────────────┘ │  │
│  │         (FastAPI + OR-Tools)   │   └─────────────────────────────────┘  │
│  └─────────────────────────────────┘                                      │
│                              │                                              │
│                              ▼                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                      FRONTEND LAYER                                  │   │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │   │
│  │  │ Dashboard    │  │ Mobile Web   │  │ Analytics    │              │   │
│  │  │ (Next.js)    │  │ (React)      │  │ (Recharts)   │              │   │
│  │  └──────────────┘  └──────────────┘  └──────────────┘              │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
         │                              │
         ▼                              ▼
┌────────────────┐           ┌─────────────────┐
│  External WMS  │           │  Client Systems │
│  (SAP, etc.)   │           │  (ERP, OMS)     │
└────────────────┘           └─────────────────┘
```

---

## 1. Tech Stack

### Backend (Hybrid Architecture)
| Component | Technology | Purpose |
|-----------|-----------|---------|
| API Framework | **Node.js + Fastify** | High-performance REST/WebSocket APIs |
| Language | **TypeScript** | Type safety across stack |
| AI Service | **Python + FastAPI** | Optimization algorithms (separate microservice) |
| Task Queue | **BullMQ + Redis** | Background job processing |
| AI/ML | **scikit-learn + OR-Tools** | Optimization algorithms (Python service) |
| Database | **PostgreSQL + TimescaleDB** | Primary + time-series data |
| Cache | **Redis** | Real-time state, caching |
| Message Broker | **Redis Pub/Sub** | API ↔ AI service communication |
| WebSocket | **Socket.io** | Real-time dashboard updates |

### Frontend
| Component | Technology | Purpose |
|-----------|-----------|---------|
| Dashboard | **Next.js 15 + React** | Admin dashboard |
| Real-time | **Socket.io** | Live updates |
| Charts | **Recharts/D3** | Data visualization |
| Mobile | **React Native** (future) | Warehouse worker app |

### Infrastructure
| Component | Technology | Purpose |
|-----------|-----------|---------|
| Cloud | **AWS/GCP** | Hosting |
| Container | **Docker + K8s** | Orchestration |
| CI/CD | **GitHub Actions** | Deployment |
| Monitoring | **Prometheus + Grafana** | Observability |
| Logging | **Loki/ELK** | Log aggregation |

---

## 2. Database Schema

### Multi-Tenancy Strategy
**Shared Database, Shared Schema** with Row-Level Security (RLS)
- `tenant_id` column on ALL tables
- PostgreSQL RLS policies for automatic filtering
- Redis keys prefixed with `tenant:{tenant_id}`

### Core Tables

```sql
-- Tenants (Warehouses/Clients)
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    plan_type VARCHAR(50) NOT NULL, -- starter, pro, enterprise
    settings JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Zones/Picking Areas
CREATE TABLE zones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    zone_type VARCHAR(50) NOT NULL, -- picking, staging, receiving
    priority INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}'
);

-- Inventory/SKU Locations
CREATE TABLE inventory_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    zone_id UUID REFERENCES zones(id),
    sku VARCHAR(100) NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    position JSONB NOT NULL, -- {aisle, bay, shelf, bin}
    last_counted_at TIMESTAMPTZ
);

-- Orders
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    external_id VARCHAR(100), -- ID from external WMS
    status VARCHAR(50) NOT NULL, -- pending, assigned, in_progress, completed
    priority_score INTEGER DEFAULT 0,
    items JSONB NOT NULL, -- [{sku, quantity, zone_id}]
    created_at TIMESTAMPTZ DEFAULT NOW(),
    due_at TIMESTAMPTZ
);

-- Workers/Staff
CREATE TABLE workers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    status VARCHAR(50) DEFAULT 'available', -- available, busy, offline
    current_zone_id UUID REFERENCES zones(id),
    skills JSONB DEFAULT '[]', -- ['forklift', 'hazardous']
    efficiency_score DECIMAL(3,2) DEFAULT 1.0,
    last_active_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tasks (Pick Assignments)
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    worker_id UUID REFERENCES workers(id),
    status VARCHAR(50) NOT NULL DEFAULT 'pending', -- pending, assigned, in_progress, completed
    task_type VARCHAR(50) NOT NULL, -- pick, replenish, cycle_count
    items JSONB NOT NULL, -- [{sku, quantity, from_location, to_location}]
    estimated_duration_seconds INTEGER,
    actual_duration_seconds INTEGER,
    route_coordinates JSONB, -- Optimized pick path
    assigned_at TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ
);

-- Optimization Runs (Audit Trail)
CREATE TABLE optimization_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    algorithm_version VARCHAR(50) NOT NULL,
    input_params JSONB NOT NULL,
    output_summary JSONB NOT NULL,
    tasks_created INTEGER,
    estimated_time_saved_seconds INTEGER,
    ran_at TIMESTAMPTZ DEFAULT NOW()
);

-- Time-series metrics (TimescaleDB hypertable)
CREATE TABLE metrics (
    time TIMESTAMPTZ NOT NULL,
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    metric_name VARCHAR(100) NOT NULL,
    metric_value DECIMAL NOT NULL,
    tags JSONB DEFAULT '{}'
);

-- Indexes
CREATE INDEX idx_tenants_id ON tenants(id);
CREATE INDEX idx_zones_tenant_id ON zones(tenant_id);
CREATE INDEX idx_inventory_tenant_sku ON inventory_locations(tenant_id, sku);
CREATE INDEX idx_orders_tenant_status ON orders(tenant_id, status);
CREATE INDEX idx_orders_tenant_due ON orders(tenant_id, due_at);
CREATE INDEX idx_tasks_tenant_status ON tasks(tenant_id, status);
CREATE INDEX idx_tasks_worker_id ON tasks(worker_id);
CREATE INDEX idx_metrics_time_tenant ON metrics(time DESC, tenant_id);
```

---

## 3. API Design

### REST Endpoints

```
# Authentication
POST   /api/v1/auth/login
POST   /api/v1/auth/refresh
POST   /api/v1/auth/logout

# Tenants
GET    /api/v1/tenants/:id
PATCH  /api/v1/tenants/:id

# Orders
GET    /api/v1/orders
POST   /api/v1/orders
GET    /api/v1/orders/:id
PATCH  /api/v1/orders/:id
DELETE /api/v1/orders/:id

# Tasks
GET    /api/v1/tasks
POST   /api/v1/tasks                   # Manual task creation
GET    /api/v1/tasks/:id
PATCH  /api/v1/tasks/:id               # Update task status
POST   /api/v1/tasks/:id/complete      # Mark complete

# Optimization
POST   /api/v1/optimize/run            # Trigger optimization
GET    /api/v1/optimize/pending        # Get pending recommendations
POST   /api/v1/optimize/apply          # Apply recommendations

# Workers
GET    /api/v1/workers
POST   /api/v1/workers
GET    /api/v1/workers/:id
PATCH  /api/v1/workers/:id

# Inventory
GET    /api/v1/inventory
POST   /api/v1/inventory/sync          # Sync from external WMS
GET    /api/v1/inventory/locations

# Analytics
GET    /api/v1/analytics/throughput
GET    /api/v1/analytics/worker-efficiency
GET    /api/v1/analytics/pick-accuracy
GET    /api/v1/analytics/dashboard

# Webhooks
POST   /api/v1/webhooks                # Register webhook
GET    /api/v1/webhooks
DELETE /api/v1/webhooks/:id

# Connectors
GET    /api/v1/connectors
POST   /api/v1/connectors/sync         # Trigger sync with external WMS
```

### WebSocket Events
```javascript
// Client -> Server
subscribe: { tenantId, channels: ['tasks', 'orders', 'workers'] }
task_update: { taskId, status }
worker_status: { workerId, status, location }

// Server -> Client
task_assigned: { taskId, workerId, items, route }
order_updated: { orderId, status }
optimization_complete: { runId, tasksCreated }
worker_heartbeat: { workerId, activeTaskId }
```

---

## 4. AI/Optimization Engine

### Core Algorithms

#### A. Task Assignment Algorithm
```python
def assign_tasks(workers, pending_orders, inventory):
    """
    Assigns orders to workers based on:
    1. Worker proximity to pick locations
    2. Worker efficiency score
    3. Order priority/due time
    4. Worker skill requirements
    5. Current workload balancing
    """
    # Implementation uses:
    # - Hungarian algorithm for optimal assignment
    # - Priority queue for urgent orders
    # - Zone-based clustering
    pass
```

#### B. Picking Route Optimization
```python
def optimize_pick_route(items, warehouse_layout):
    """
    Optimizes the pick path using:
    1. Traveling Salesman Problem (TSP) solver
    2. Warehouse constraints (aisles, one-way)
    3. Zone sequencing (Ratcliff & Rosenthal)
    4. S-shape vs largest gap strategy selection
    """
    # Implementation uses OR-Tools constraint solver
    pass
```

#### C. Priority Scoring
```python
def calculate_order_priority(order):
    """
    Orders scored by:
    1. Due date proximity (exponential decay)
    2. Customer tier (VIP customers)
    3. Order value (high value first)
    4. Shipping deadline (same-day cutoffs)
    5. Items availability (waiting on restock)
    """
    score = (
        due_date_weight * time_decay(order.due_at) +
        customer_tier_weight * order.customer.tier +
        value_weight * order.total_value +
        shipping_weight * shipping_urgency(order.shipping_method)
    )
    return score
```

### Optimization Pipeline
```
┌──────────────────────────────────────────────────────────────┐
│                     OPTIMIZATION ENGINE                       │
├──────────────────────────────────────────────────────────────┤
│                                                               │
│  1. INGEST    → Pull pending orders, worker status, inventory │
│  2. SCORE     → Calculate priority scores for all orders      │
│  3. CLUSTER   → Group orders by zone and pick density        │
│  4. ASSIGN    → Match tasks to available workers             │
│  5. ROUTE     → Calculate optimal pick paths per task        │
│  6. VALIDATE  → Check constraints (capacity, skills, time)   │
│  7. PERSIST   → Save tasks + update optimization log         │
│  8. NOTIFY    → Push assignments via WebSocket               │
│                                                               │
└──────────────────────────────────────────────────────────────┘
```

---

## 5. Integration Architecture

### External System Connectors

```python
# Connector Interface
class WMSConnector(ABC):
    @abstractmethod
    def fetch_orders(self) -> List[Order]:
        pass

    @abstractmethod
    def fetch_inventory(self) -> List[InventoryLocation]:
        pass

    @abstractmethod
    def push_task_status(self, task_id: str, status: str) -> bool:
        pass

# Built-in Connectors
class SAPConnector(WMSConnector):
    """SAP EWM integration"""

class ManhattanConnector(WMSConnector):
    """Manhattan SCALE integration"""

class NetSuiteConnector(WMSConnector):
    """NetSuite WMS integration"""

class GenericRESTConnector(WMSConnector):
    """Generic REST API connector with configurable endpoints"""
```

### Sync Patterns
- **Polling**: Every 5 minutes (configurable per tenant)
- **Webhooks**: Push from external WMS when available
- **Queue**: Async processing of large syncs

---

## 6. Dashboard UI Components

```
┌────────────────────────────────────────────────────────────────────┐
│  WOS DASHBOARD                                                      │
├────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │ Orders To Pick│  │ Active Tasks │  │ Workers      │             │
│  │      147     │  │      23      │  │    12/15     │             │
│  └──────────────┘  └──────────────┘  └──────────────┘             │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                    LIVE PICKER MAP                           │  │
│  │                                                              │  │
│  │   Zone A    Zone B    Zone C    Zone D                       │  │
│  │   [■■■■]    [■■□□]    [■□□□]    [■■■■]                      │  │
│  │    4/5       2/4       1/4       4/4                         │  │
│  │                                                              │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                      │
│  ┌─────────────────────────────────┐  ┌────────────────────────────┐ │
│  │     PENDING TASKS               │  │     WORKER STATUS          │ │
│  │ ┌─────────────────────────────┐ │  │ ┌────────────────────────┐ │ │
│  │ │ ORD-2341 • High Priority    │ │  │ │ John • Zone A • Picking│ │ │
│  │ │ 5 items • Est: 8 min        │ │  │ │ Task: ORD-2338        │ │ │
│  │ └─────────────────────────────┘ │  │ └────────────────────────┘ │ │
│  │ ┌─────────────────────────────┐ │  │ ┌────────────────────────┐ │ │
│  │ │ ORD-2342 • Medium Priority  │ │  │ │ Sara • Zone B • Idle    │ │ │
│  │ │ 3 items • Est: 5 min        │ │  │ └────────────────────────┘ │ │
│  │ └─────────────────────────────┘ │  └────────────────────────────┘ │
│  └─────────────────────────────────┘                                │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                    OPTIMIZATION CONTROLS                     │  │
│  │  [Run Optimization]  [Auto-Mode: ON]  [Last Run: 2 min ago]  │  │
│  └──────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────┘
```

---

## 7. Deployment Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              LOAD BALANCER                              │
│                            (AWS ALB / GCP LB)                           │
└─────────────────────────────────────────────────────────────────────────┘
                                      │
                ┌─────────────────────┼─────────────────────┐
                │                     │                     │
                ▼                     ▼                     ▼
┌───────────────────────┐ ┌───────────────────────┐ ┌───────────────────────┐
│   API GATEWAY (Kong)  │ │   API GATEWAY (Kong)  │ │   API GATEWAY (Kong)  │
└───────────────────────┘ └───────────────────────┘ └───────────────────────┘
                │                     │                     │
                └─────────────────────┼─────────────────────┘
                                      │
                ┌─────────────────────┼─────────────────────┐
                │                     │                     │
                ▼                     ▼                     ▼
┌───────────────────────┐ ┌───────────────────────┐ ┌───────────────────────┐
│  FastAPI Pod (x3)     │ │  FastAPI Pod (x3)     │ │  FastAPI Pod (x3)     │
│  • API Server         │ │  • API Server         │ │  • API Server         │
│  • WebSocket Server   │ │  • WebSocket Server   │ │  • WebSocket Server   │
└───────────────────────┘ └───────────────────────┘ └───────────────────────┘
                │                     │                     │
                └─────────────────────┼─────────────────────┘
                                      │
                ┌─────────────────────┼─────────────────────┐
                │                     │                     │
                ▼                     ▼                     ▼
┌───────────────────────┐ ┌───────────────────────┐ ┌───────────────────────┐
│  Celery Worker (x5)   │ │  Celery Worker (x5)   │ │  Celery Worker (x5)   │
│  • Task Assignment    │ │  • Route Optimization │ │  • Data Sync          │
│  • AI Processing      │ │  • Priority Scoring   │ │  • Analytics          │
└───────────────────────┘ └───────────────────────┘ └───────────────────────┘
                                      │
                ┌─────────────────────┼─────────────────────┐
                │                     │                     │
                ▼                     ▼                     ▼
┌───────────────────────┐ ┌───────────────────────┐ ┌───────────────────────┐
│ PostgreSQL (Primary)  │ │ PostgreSQL (Replica)  │ │ PostgreSQL (Replica)  │
│ + TimescaleDB         │ │ + TimescaleDB         │ │ + TimescaleDB         │
└───────────────────────┘ └───────────────────────┘ └───────────────────────┘
                                      │
                ┌─────────────────────┼─────────────────────┐
                │                     │                     │
                ▼                     ▼                     ▼
┌───────────────────────┐ ┌───────────────────────┐ ┌───────────────────────┐
│ Redis Cluster         │ │ RabbitMQ/Kafka        │ │ ClickHouse            │
│ • Cache               │ │ • Message Queue       │ │ • Analytics Warehouse │
│ • Sessions            │ │ • Event Stream        │ │                       │
└───────────────────────┘ └───────────────────────┘ └───────────────────────┘
```

---

## 8. Security & Compliance

### Authentication
- JWT-based authentication
- OAuth 2.0 / OpenID Connect for SSO
- API keys for external integrations

### Authorization
- Role-Based Access Control (RBAC)
- Tenant isolation at all layers
- Row-Level Security (RLS) in PostgreSQL

### Data Protection
- Encryption at rest (KMS)
- Encryption in transit (TLS 1.3)
- PII data masking for analytics
- GDPR compliance features

### Rate Limiting
- Per-tenant rate limits
- Per-IP rate limits
- Burst protection

---

## 9. Monitoring & Observability

### Metrics to Track
- **Operational**: Orders processed, task completion rate, worker utilization
- **Performance**: API latency, optimization runtime, database query times
- **Business**: Throughput improvement, error reduction, time saved

### Dashboards
- Grafana dashboards for real-time metrics
- Custom tenant-facing analytics dashboard
- Alert system (PagerDuty) for critical issues

### Logging
- Structured JSON logging
- Centralized log aggregation
- Trace ID propagation across services

---

## 10. Scalability Considerations

### Horizontal Scaling
- Stateless API servers (scale with load)
- Celery workers for CPU-intensive optimization
- Database read replicas for analytics queries

### Vertical Scaling
- TimescaleDB for time-series data growth
- Redis cluster for cache scaling
- ClickHouse for analytics workloads

### Performance Targets
- API latency: < 100ms (p95)
- Optimization run: < 5 seconds for 1000 orders
- Dashboard load: < 2 seconds initial paint

---

## Next Steps

1. **Set up development environment**
   - Initialize Python project with Poetry
   - Set up PostgreSQL with TimescaleDB
   - Configure Redis and Celery

2. **Implement core models**
   - Database schema migration
   - ORM models (SQLAlchemy)
   - Pydantic schemas for API

3. **Build MVP APIs**
   - Authentication endpoints
   - Order CRUD operations
   - Basic task assignment

4. **Implement first optimization algorithm**
   - Priority scoring
   - Simple task assignment
   - Basic route optimization

5. **Create initial dashboard**
   - Next.js setup
   - Real-time task view
   - Worker status display
