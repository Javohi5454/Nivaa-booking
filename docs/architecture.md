# Nivaa Booking SaaS Platform Architecture

## Product Vision

Nivaa Booking is an enterprise SaaS platform for restaurant reservations in Uzbekistan, designed to scale from 100 restaurants to 10,000+ restaurants and 1M+ users across CIS markets.

The platform is not a single restaurant booking website. It is a multi-tenant operating system for restaurants: booking, floor planning, customer management, payments, loyalty, analytics, integrations, notifications, and AI-assisted demand management.

## Target Scale

| Stage | Scale target | Architectural implication |
|---|---:|---|
| Stage 1 | 100 restaurants | Modular monolith or small service set, strong tenant isolation from day one |
| Stage 2 | 1,000 restaurants | Service extraction, async queues, search, read replicas |
| Stage 3 | 10,000 restaurants | Kubernetes, partitioning, RLS discipline, event-driven integration layer |
| Stage 4 | 1M+ users | Regional scaling, CDN, multi-cluster, analytics warehouse, ML pipelines |

## Recommended Architecture

Use a service-oriented architecture with a shared PostgreSQL database per region, tenant-scoped rows, PostgreSQL Row Level Security, Redis locks, RabbitMQ events, Elasticsearch search, and Kubernetes-managed services.

Initial implementation can start as a modular NestJS backend with clear service boundaries, then extract high-load domains into independently deployable services.

## Multi-Tenant Strategy

| Architecture | Score | Notes |
|---|---:|---|
| Shared Database + Tenant ID + RLS | 5/5 | Best balance for 10,000+ restaurants, cost, migrations, analytics, and operational simplicity |
| Separate Schema | 4/5 | Stronger isolation, but migrations across 10,000 schemas become expensive |
| Separate Database | 3/5 | Best isolation for enterprise/private tenants, too expensive and operationally heavy as default |
| Shared Schema without RLS | 2/5 | Simple, but too risky for SaaS tenant isolation |

### Why Shared Database + Tenant ID + RLS

This is the best default for Nivaa because most restaurants are small or mid-market tenants, the platform needs fast onboarding, low operational cost, unified analytics, and consistent feature rollout. One schema with `tenant_id` on tenant-owned tables keeps migrations simple. PostgreSQL RLS gives a database-level isolation backstop if application code misses a filter.

Separate databases should remain available only for premium enterprise tenants later, for example national chains requiring dedicated infrastructure.

### Tenant Isolation Model

Every tenant-scoped table includes:

- `tenant_id UUID NOT NULL`
- composite indexes starting with `tenant_id`
- foreign keys that preserve tenant boundaries where practical
- PostgreSQL RLS policies using a session variable: `app.current_tenant_id`

Request flow:

1. API Gateway validates JWT.
2. Tenant resolver extracts tenant from subdomain, restaurant slug, API key, or admin context.
3. Backend opens transaction.
4. Backend sets `SET LOCAL app.current_tenant_id = '<tenant-id>'`.
5. Prisma queries run inside the tenant-scoped transaction.
6. RLS blocks accidental cross-tenant reads/writes.

### Avoiding Data Leaks

- No tenant-owned query may run outside tenant context.
- All tenant tables enforce RLS.
- Admin cross-tenant access uses explicit platform role and separate database policy.
- API DTOs never accept `tenant_id` from restaurant staff clients.
- Audit logs record actor, tenant, IP, action, resource, and request id.
- Background jobs carry tenant id in message metadata and set DB session tenant before processing.
- Integration webhooks are mapped to tenant by verified merchant id, not request body trust.

### Scaling to 10,000+ Restaurants

- Add composite indexes: `(tenant_id, status)`, `(tenant_id, starts_at)`, `(tenant_id, table_id, starts_at, ends_at)`.
- Partition large tables by time, and optionally hash partition by `tenant_id` for bookings/events.
- Use read replicas for analytics and restaurant dashboards.
- Move immutable analytics to warehouse storage later.
- Use RabbitMQ for notifications, reminders, payments, POS sync, AI feature jobs.
- Use Redis for short-lived locks, holds, queues, rate limits, and availability cache.
- Keep tenant id in every log, metric, trace, and event.

## System Context

```mermaid
flowchart LR
  Guest[Guest Web / Mobile Web] --> CF[Cloudflare]
  Staff[Restaurant Admin] --> CF
  Platform[Platform Admin] --> CF
  CF --> NGINX[NGINX Ingress]
  NGINX --> Web[Next.js App]
  NGINX --> API[API Gateway / NestJS]
  API --> Auth[Auth Service]
  API --> Booking[Booking Service]
  API --> Table[Table Management Service]
  API --> Tenant[Tenant Service]
  API --> Payment[Payment Service]
  API --> Notify[Notification Service]
  API --> Loyalty[Loyalty Service]
  API --> Analytics[Analytics Service]
  API --> AI[AI Services]
  Booking --> PG[(PostgreSQL)]
  Table --> PG
  Auth --> PG
  Payment --> PG
  Loyalty --> PG
  Analytics --> PG
  Booking --> Redis[(Redis)]
  API --> MQ[(RabbitMQ)]
  Search[Search Service] --> ES[(Elasticsearch)]
  MQ --> Notify
  MQ --> AI
  MQ --> POS[POS Integration Service]
```

## Core Runtime Components

- Next.js App Router frontend for public booking, restaurant admin, and platform admin.
- NestJS API Gateway for REST, OpenAPI, auth, rate limiting, request context, and routing.
- PostgreSQL as system of record.
- Prisma ORM with strict transaction patterns.
- Redis for distributed locks, table holds, sessions, rate limits, and cache.
- RabbitMQ for durable async workflows.
- Elasticsearch for restaurant discovery, cuisine, district, and natural-language-ish filters.
- Socket.io for real-time floor map and booking state.
- Kubernetes for production orchestration.

## Race-Safe Booking Flow

```mermaid
sequenceDiagram
  participant U as User
  participant API as Booking API
  participant R as Redis
  participant DB as PostgreSQL
  participant MQ as RabbitMQ
  participant P as Payment

  U->>API: Request booking hold
  API->>R: Acquire lock tenant:table:time
  R-->>API: Lock acquired
  API->>DB: Transaction starts, set tenant context
  API->>DB: Check working hours, capacity, overlaps, table status
  API->>DB: Create BOOKING_HOLD expires in 5 minutes
  API->>R: Store hold TTL 5 minutes
  API->>MQ: Schedule hold expiration
  API-->>U: Hold token + payment/deposit requirement
  U->>P: Pay deposit if required
  P-->>API: Signed payment webhook
  API->>DB: Transaction, optimistic version check
  API->>DB: Confirm booking, mark hold consumed
  API->>MQ: booking.confirmed event
  API->>R: Release lock / invalidate availability
```

## Booking Safety Mechanisms

- Redis distributed lock around `(tenant_id, table_id or table_group_id, time_range)`.
- PostgreSQL transaction for validation and booking creation.
- Optimistic locking via `version` on tables, bookings, and holds.
- Exclusion logic for overlapping booking windows.
- Automatic hold expiration using Redis TTL + RabbitMQ delayed retry + DB cleanup.
- Unique idempotency keys for payment and booking confirmation.
- Webhook signature validation for payment providers.

## Real-Time Table Management

Restaurant staff can create halls, floors, zones, terraces, VIP zones, and tables. Tables support coordinates, shape, size, rotation, merge/split, maintenance closure, manual reservation, and live status.

Socket.io rooms:

- `tenant:{tenantId}:floor:{floorId}`
- `tenant:{tenantId}:booking:{bookingId}`
- `tenant:{tenantId}:admin`

Events:

- `table.created`
- `table.updated`
- `table.deleted`
- `table.status.changed`
- `booking.hold.created`
- `booking.confirmed`
- `booking.cancelled`
- `floor.layout.updated`

Server remains authoritative. Clients send intents, not trusted final state.

## AI Architecture

AI features should be event-driven and explainable. The first production version should use deterministic business rules plus ML-ready data capture, then graduate to trained models.

AI modules:

- Recommendation service: history, cuisine, budget, district, party size, time preference.
- Occupancy prediction: historical bookings, day of week, holidays, weather, events.
- Dynamic booking: alternative time/table suggestions when requested slot is full.
- Chat assistant: restaurant discovery by natural language query with guardrails.

AI data sources:

- bookings
- visits
- cancellations
- no-shows
- payments
- restaurant tags
- search behavior
- queue conversions

AI safety:

- never expose another tenant's raw data
- train global models only on anonymized aggregated features
- tenant-specific fine-tuning requires tenant consent
- log prompt, input features, output, confidence, and user action for evaluation

