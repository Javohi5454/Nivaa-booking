-- PostgreSQL Row Level Security baseline for Nivaa Booking.
-- Run after Prisma migrations. Expand the table list as new tenant-owned tables are added.

CREATE OR REPLACE FUNCTION app_current_tenant_id()
RETURNS uuid AS $$
  SELECT NULLIF(current_setting('app.current_tenant_id', true), '')::uuid;
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION app_is_platform_admin()
RETURNS boolean AS $$
  SELECT COALESCE(NULLIF(current_setting('app.is_platform_admin', true), '')::boolean, false);
$$ LANGUAGE sql STABLE;

-- Example policy template:
-- ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY tenant_isolation_bookings ON bookings
--   USING (app_is_platform_admin() OR "tenantId" = app_current_tenant_id())
--   WITH CHECK (app_is_platform_admin() OR "tenantId" = app_current_tenant_id());

DO $$
DECLARE
  table_name text;
  tables text[] := ARRAY[
    'users',
    'restaurants',
    'floors',
    'halls',
    'zones',
    'restaurant_tables',
    'table_joins',
    'table_maintenance',
    'working_hours',
    'customers',
    'booking_holds',
    'bookings',
    'booking_tables',
    'payments',
    'notifications',
    'queue_entries',
    'loyalty_accounts',
    'loyalty_transactions',
    'promo_codes',
    'promo_redemptions',
    'customer_visits',
    'integration_connections',
    'integration_sync_logs',
    'audit_logs'
  ];
BEGIN
  FOREACH table_name IN ARRAY tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON %I', table_name, table_name);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_%I ON %I USING (app_is_platform_admin() OR "tenantId" = app_current_tenant_id()) WITH CHECK (app_is_platform_admin() OR "tenantId" = app_current_tenant_id())',
      table_name,
      table_name
    );
  END LOOP;
END $$;

