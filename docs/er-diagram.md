# ER Diagram

```mermaid
erDiagram
  Tenant ||--o{ Restaurant : owns
  Tenant ||--o{ User : contains
  Tenant ||--o{ Role : defines
  Tenant ||--o{ Customer : contains
  Tenant ||--o{ Booking : contains
  Tenant ||--o{ AuditLog : records

  Restaurant ||--o{ Floor : has
  Restaurant ||--o{ Hall : has
  Restaurant ||--o{ WorkingHour : has
  Restaurant ||--o{ RestaurantCuisine : tagged
  RestaurantCuisine }o--|| Cuisine : references

  Floor ||--o{ Hall : contains
  Hall ||--o{ Zone : contains
  Zone ||--o{ RestaurantTable : contains
  RestaurantTable ||--o{ TableJoin : primary_table
  RestaurantTable ||--o{ TableJoin : joined_table
  RestaurantTable ||--o{ BookingTable : assigned
  RestaurantTable ||--o{ TableMaintenance : closed

  Customer ||--o{ Booking : makes
  Booking ||--o{ BookingTable : uses
  Booking ||--o{ Payment : paid_by
  Booking ||--o{ Notification : notifies
  Booking ||--o{ BookingHold : starts_as
  Booking ||--o{ LoyaltyTransaction : earns

  BookingHold ||--o{ BookingTable : reserves
  QueueEntry }o--|| Customer : belongs_to
  QueueEntry }o--|| Restaurant : waits_for

  User ||--o{ UserRole : has
  Role ||--o{ UserRole : assigned
  Role ||--o{ RolePermission : grants
  Permission ||--o{ RolePermission : included

  Customer ||--o{ CustomerVisit : visits
  Customer ||--o{ LoyaltyAccount : owns
  LoyaltyAccount ||--o{ LoyaltyTransaction : changes
  PromoCode ||--o{ PromoRedemption : redeemed

  PaymentProvider ||--o{ Payment : processes
  IntegrationConnection ||--o{ IntegrationSyncLog : syncs
```

## Tenant-Scoped Tables

These tables must include `tenant_id` and RLS policies:

- users
- roles
- permissions through role mappings
- restaurants
- floors
- halls
- zones
- restaurant_tables
- table_joins
- table_maintenance
- working_hours
- customers
- bookings
- booking_holds
- booking_tables
- payments
- notifications
- queue_entries
- loyalty_accounts
- loyalty_transactions
- promo_codes
- promo_redemptions
- integrations
- audit_logs

