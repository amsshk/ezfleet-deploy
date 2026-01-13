-- Create csv_staging schema for import staging
CREATE SCHEMA IF NOT EXISTS csv_staging;

-- Create staging tables that mirror the production tables
CREATE TABLE IF NOT EXISTS csv_staging.customer_profiles_staging (LIKE public.customer_profiles INCLUDING ALL);
CREATE TABLE IF NOT EXISTS csv_staging.rentals_staging (LIKE public.rentals INCLUDING ALL);
CREATE TABLE IF NOT EXISTS csv_staging.rental_payments_staging (LIKE public.rental_payments INCLUDING ALL);
CREATE TABLE IF NOT EXISTS csv_staging.staff_staging (LIKE public.staff INCLUDING ALL);
CREATE TABLE IF NOT EXISTS csv_staging.orders_staging (LIKE public.orders INCLUDING ALL);
CREATE TABLE IF NOT EXISTS csv_staging.invoices_staging (LIKE public.invoices INCLUDING ALL);

-- Add staging tables for other commonly imported entities
CREATE TABLE IF NOT EXISTS csv_staging.vehicles_staging (LIKE public.vehicles INCLUDING ALL);
CREATE TABLE IF NOT EXISTS csv_staging.bank_transactions_staging (LIKE public.bank_transactions INCLUDING ALL);
CREATE TABLE IF NOT EXISTS csv_staging.blacklists_staging (LIKE public.blacklists INCLUDING ALL);
CREATE TABLE IF NOT EXISTS csv_staging.customer_blacklist_staging (LIKE public.customer_blacklist INCLUDING ALL);

-- Grant access to authenticated users for staging operations
GRANT USAGE ON SCHEMA csv_staging TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA csv_staging TO authenticated;