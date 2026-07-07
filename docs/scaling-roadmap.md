# Scaling Roadmap

## Stage 1: 100 Restaurants

Architecture:

- Next.js web app.
- Modular NestJS backend.
- PostgreSQL primary database.
- Redis for locks, cache, and rate limits.
- RabbitMQ for notifications and reminders.
- Docker Compose for development.
- Single Kubernetes cluster for production.

Focus:

- tenant isolation
- race-safe booking
- table map editor
- payment deposits
- SMS/email reminders
- restaurant admin dashboard

## Stage 2: 1,000 Restaurants

Add:

- read replica for analytics
- Elasticsearch for restaurant search
- dedicated notification workers
- dedicated payment workers
- WebSocket horizontal scaling via Redis adapter
- index review and slow query monitoring

Operational targets:

- p95 API latency below 250 ms for reads
- p95 booking hold creation below 500 ms
- no overbooking incidents

## Stage 3: 10,000 Restaurants

Add:

- hash/time partitioning for bookings, audit logs, events
- per-service Kubernetes HPA
- API gateway autoscaling
- regional cache strategy
- separate integration workers per provider
- analytics warehouse pipeline
- tenant plan-based rate limits

Database:

- partition `bookings` by month
- partition `audit_logs` by month
- partition `events` by month
- create high-cardinality indexes with `tenant_id` first

## Stage 4: 1M+ Users

Add:

- multi-region active-passive first, active-active later
- regional read replicas
- CDN for public restaurant pages and assets
- async AI pipelines
- vector search for AI assistant
- event lake for recommendations and occupancy prediction

## Scaling Rules

- Do not shard before RLS, indexes, partitioning, and read replicas are exhausted.
- Keep booking writes strongly consistent.
- Cache availability carefully. Cache can speed reads, but DB transaction remains source of truth.
- Every async message must be idempotent.
- Every external payment webhook must be replay-safe.

