# Microservices Structure

## Recommended Service Boundaries

Start with a modular NestJS monorepo. Extract services when load, team ownership, or deployment cadence justifies it.

```text
apps/
  api-gateway/
  auth-service/
  tenant-service/
  restaurant-service/
  table-service/
  booking-service/
  queue-service/
  payment-service/
  notification-service/
  loyalty-service/
  analytics-service/
  search-service/
  ai-service/
  integration-service/
  websocket-gateway/
libs/
  common/
  database/
  auth/
  tenant-context/
  observability/
  contracts/
  events/
```

## Services

| Service | Responsibility | Storage |
|---|---|---|
| API Gateway | Auth boundary, REST routing, OpenAPI, rate limits | Redis for limits |
| Auth Service | Users, sessions, JWT refresh rotation, RBAC | PostgreSQL, Redis |
| Tenant Service | Tenant onboarding, plan, domains, settings | PostgreSQL |
| Restaurant Service | Restaurant profiles, menus, working hours, media | PostgreSQL, object storage |
| Table Service | Floors, halls, zones, tables, layout versioning | PostgreSQL, Redis cache |
| Booking Service | Holds, reservations, availability, cancellation | PostgreSQL, Redis locks |
| Queue Service | Waitlist and auto-offer flow | PostgreSQL, Redis |
| Payment Service | Payme, Click, Uzcard, Humo, deposits, refunds | PostgreSQL |
| Notification Service | SMS, email, push, reminders | PostgreSQL, RabbitMQ |
| Loyalty Service | Points, cashback, promo codes, VIP levels | PostgreSQL |
| Analytics Service | Operational metrics, heat maps, reports | PostgreSQL read replica, warehouse later |
| Search Service | Restaurant search and filtering | Elasticsearch |
| AI Service | Recommendations, occupancy prediction, chat | PostgreSQL features, vector store later |
| Integration Service | iiko, R-Keeper, Poster, JOWI, CRM sync | PostgreSQL, RabbitMQ |
| WebSocket Gateway | Real-time floor map and booking state | Redis pub/sub |

## Event Contracts

Use RabbitMQ topic exchange `nivaa.events`.

Important routing keys:

- `tenant.created`
- `restaurant.updated`
- `table.layout.updated`
- `booking.hold.created`
- `booking.hold.expired`
- `booking.confirmed`
- `booking.cancelled`
- `payment.succeeded`
- `payment.failed`
- `queue.offer.created`
- `notification.sms.requested`
- `notification.email.requested`
- `integration.pos.sync.requested`

Event envelope:

```json
{
  "eventId": "uuid",
  "eventType": "booking.confirmed",
  "tenantId": "uuid",
  "actorId": "uuid-or-null",
  "occurredAt": "2026-07-07T12:00:00.000Z",
  "correlationId": "uuid",
  "idempotencyKey": "string",
  "payload": {}
}
```

## Booking Service Modules

```text
booking-service/
  src/
    booking.module.ts
    commands/
      create-hold.command.ts
      confirm-booking.command.ts
      cancel-booking.command.ts
      expire-hold.command.ts
    domain/
      availability.service.ts
      booking-policy.service.ts
      overlap-detector.service.ts
      capacity-planner.service.ts
      deposit-policy.service.ts
    infra/
      redis-lock.service.ts
      booking.repository.ts
      booking-events.publisher.ts
    api/
      booking.controller.ts
      dto/
```

## Table Management Modules

```text
table-service/
  src/
    table.module.ts
    floor/
    hall/
    zone/
    table/
    layout-version/
    realtime/
    maintenance/
```

## Frontend Structure

```text
apps/web/
  app/
    (public)/
      restaurants/
      booking/
    (restaurant-admin)/
      dashboard/
      floor-plan/
      bookings/
      analytics/
      customers/
      settings/
    (platform-admin)/
      tenants/
      billing/
      risk/
  components/
    ui/
    booking/
    floor-plan/
    analytics/
  lib/
    api/
    auth/
    tenant/
    query/
    validation/
  stores/
```

