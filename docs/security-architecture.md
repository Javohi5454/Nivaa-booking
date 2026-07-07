# Cyber Security Architecture

## Security Baseline

Nivaa Booking handles customer PII, payments, restaurant business data, and operational analytics. Security must be part of the architecture, not a late hardening pass.

## Identity and Access

- JWT access tokens with short TTL, 10-15 minutes.
- Refresh token rotation with reuse detection.
- Argon2id password hashing.
- RBAC with tenant-scoped roles.
- Permission checks at controller, service, and policy layers.
- Optional MFA for restaurant owners and platform admins.
- Platform admin access separated from tenant admin access.

Roles:

- `PLATFORM_OWNER`
- `PLATFORM_ADMIN`
- `TENANT_OWNER`
- `RESTAURANT_MANAGER`
- `HOST`
- `WAITER`
- `ANALYST`
- `CUSTOMER`

## OWASP Top 10 Controls

| Risk | Control |
|---|---|
| Broken access control | RLS, RBAC, policy guards, tenant context middleware |
| Cryptographic failures | TLS everywhere, encrypted secrets, no sensitive logs |
| Injection | Prisma parameterization, DTO validation, no raw SQL without review |
| Insecure design | threat modeling for booking, payments, tenant isolation |
| Security misconfiguration | hardened Docker images, Kubernetes network policies |
| Vulnerable components | Dependabot, npm audit, Snyk/OSV scan |
| Auth failures | refresh rotation, lockout, rate limits, MFA |
| Integrity failures | signed webhooks, CI checks, immutable containers |
| Logging failures | audit logs, central logs, security alerts |
| SSRF | outbound allowlists for integration connectors |

## Tenant Isolation Security

- RLS enabled on every tenant-owned table.
- Backend sets `app.current_tenant_id` inside every transaction.
- Service tests must include cross-tenant denial cases.
- No public endpoint accepts `tenant_id` from body as authority.
- Admin impersonation requires explicit audit event.

## Web Security

- CSRF protection for cookie-based browser sessions.
- CORS allowlist per environment.
- Helmet security headers.
- Content Security Policy.
- XSS protection via React escaping, sanitization for rich text, no unsafe HTML by default.
- Secure cookies: `HttpOnly`, `Secure`, `SameSite=Lax` or `Strict`.

## API Security

- Rate limiting by IP, tenant, user, route, and phone number.
- Request body limits.
- Zod or class-validator DTO validation.
- Idempotency keys for booking confirmation and payments.
- Webhook signature validation for Payme, Click, Uzcard, Humo.
- API keys hashed at rest.

## File Upload Security

- Validate MIME and file extension.
- Re-encode uploaded images.
- Store outside web root in object storage.
- Virus scanning for enterprise uploads.
- Signed URLs with short TTL.
- Per-tenant storage quotas.

## Audit Logging

Record:

- actor id
- tenant id
- role
- IP
- user agent
- action
- resource type/id
- before/after diff for critical mutations
- request id
- correlation id

Critical audited actions:

- login/logout
- failed login
- role changes
- tenant settings changes
- table layout changes
- booking manual override
- payment refund
- POS integration settings
- admin impersonation

## Secrets Management

Development uses `.env`. Production uses Kubernetes secrets backed by a cloud secret manager. Secrets are never committed.

