-- Grant permissions for blacklists_staging sequence
DO $$
DECLARE
    seq_name text;
BEGIN
    SELECT pg_get_serial_sequence('csv_staging.blacklists_staging', 'id') INTO seq_name;
    IF seq_name IS NOT NULL THEN
        EXECUTE format('GRANT USAGE, SELECT ON SEQUENCE %s TO authenticated', seq_name);
        EXECUTE format('GRANT USAGE, SELECT ON SEQUENCE %s TO service_role', seq_name);
    END IF;
END $$;