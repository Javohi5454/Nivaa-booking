# Monitoring Stack

## Tools

- Prometheus for metrics.
- Grafana for dashboards.
- Loki for logs.
- OpenTelemetry for traces.
- Alertmanager for alerts in production.

## Required Metrics

API:

- request count by route, method, status
- p50/p95/p99 latency
- error rate
- rate-limit rejections
- auth failures

Booking:

- hold creation latency
- hold expiration count
- lock acquisition failures
- overbooking prevention count
- confirmed bookings
- cancellations
- no-shows

Tenant:

- active restaurants
- bookings per tenant
- notification usage per tenant
- payment volume per tenant

Infrastructure:

- PostgreSQL connections, slow queries, locks
- Redis memory and evictions
- RabbitMQ queue depth and consumer lag
- Elasticsearch query latency
- WebSocket connected clients

## Alerts

- API p95 latency > 750 ms for 5 minutes.
- Booking confirmation error rate > 1%.
- Redis unavailable.
- RabbitMQ queue lag > 10,000 messages.
- PostgreSQL CPU > 80% for 10 minutes.
- Any overbooking incident.
- Payment webhook signature failures spike.
- SMS provider failure rate > 5%.

