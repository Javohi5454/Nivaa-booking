# Development Roadmap

## Phase 0: Foundation

- Monorepo setup.
- Next.js App Router.
- NestJS API Gateway.
- Prisma + PostgreSQL.
- Redis + RabbitMQ.
- Docker Compose dev environment.
- Auth, tenant context, RBAC.
- RLS policies and tenant isolation tests.

## Phase 1: MVP Booking Platform

- Public restaurant listing and restaurant profile.
- Booking form with +998 phone validation.
- Restaurant working hours.
- Table capacity and availability check.
- Booking hold for 5 minutes.
- Confirmation SMS and email.
- QR code and booking number.
- Customer cancel/change link.
- Restaurant admin booking list.

## Phase 2: Table Management

- Floor, hall, zone, terrace, VIP zone.
- Interactive table editor.
- Drag, resize, rotate, merge, split.
- Maintenance closure.
- Manual reservation.
- Real-time updates via WebSocket.
- Layout versioning and audit logs.

## Phase 3: Payments and Notifications

- Payme integration.
- Click integration.
- Uzcard/Humo deposit flow.
- Eskiz SMS.
- Resend/SMTP email.
- Firebase push.
- Reminder scheduler: 24h, 3h, 1h.
- Refund and cancellation policies.

## Phase 4: Queue and Loyalty

- Waitlist when no tables are available.
- Auto-offer on cancellation.
- Time-limited queue hold.
- Bonus points.
- Cashback.
- Promo codes.
- VIP levels.
- Personal offers.

## Phase 5: Analytics and Integrations

- Restaurant dashboard.
- Booking, cancellation, occupancy, average check.
- Heat map by table.
- Customer history.
- POS integrations: iiko, R-Keeper, Poster, JOWI.
- CRM synchronization.

## Phase 6: AI Features

- Recommendation engine.
- Occupancy prediction.
- Alternative time suggestions.
- AI chat assistant.
- Model evaluation and feedback loops.

## Phase 7: Enterprise and CIS Expansion

- White-label restaurant domains.
- Dedicated enterprise tenant option.
- Multi-language support: Uzbek, Russian, English.
- Regional payment providers.
- Multi-region deployment.

