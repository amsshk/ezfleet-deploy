-- Create helper functions for staging operations

-- Function to insert into staging tables dynamically
CREATE OR REPLACE FUNCTION public.insert_into_staging(staging_table text, row_data jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, csv_staging
AS $$
DECLARE
  insert_sql text;
  columns_list text;
  values_list text;
  col_name text;
  col_value text;
BEGIN
  -- Build column and value lists from JSON
  SELECT 
    string_agg(quote_ident(key), ', '),
    string_agg(
      CASE 
        WHEN jsonb_typeof(value) = 'null' THEN 'NULL'
        WHEN jsonb_typeof(value) = 'number' THEN value::text
        WHEN jsonb_typeof(value) = 'boolean' THEN value::text
        ELSE quote_literal(value #>> '{}')
      END, 
      ', '
    )
  INTO columns_list, values_list
  FROM jsonb_each(row_data);

  -- Execute dynamic insert
  insert_sql := format(
    'INSERT INTO csv_staging.%I (%s) VALUES (%s)',
    staging_table,
    columns_list,
    values_list
  );
  
  EXECUTE insert_sql;
END;
$$;

-- Function to truncate staging tables
CREATE OR REPLACE FUNCTION public.truncate_staging_table(table_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, csv_staging
AS $$
BEGIN
  EXECUTE format('TRUNCATE TABLE %s', table_name);
END;
$$;

-- Function to commit staging data to production
CREATE OR REPLACE FUNCTION public.commit_staging_to_production(staging_table_name text, production_table_name text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, csv_staging
AS $$
DECLARE
  rows_affected integer;
BEGIN
  -- Insert all staging data into production
  EXECUTE format(
    'INSERT INTO public.%I SELECT * FROM csv_staging.%I ON CONFLICT DO NOTHING',
    production_table_name,
    staging_table_name
  );
  
  GET DIAGNOSTICS rows_affected = ROW_COUNT;
  
  -- Clear staging table after commit
  EXECUTE format('TRUNCATE TABLE csv_staging.%I', staging_table_name);
  
  RETURN rows_affected;
END;
$$;

-- Function to preview staging data
CREATE OR REPLACE FUNCTION public.get_staging_preview(staging_table_name text, row_limit integer DEFAULT 50)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, csv_staging
AS $$
DECLARE
  result jsonb;
BEGIN
  EXECUTE format(
    'SELECT jsonb_agg(row_to_json(t)) FROM (SELECT * FROM csv_staging.%I LIMIT %s) t',
    staging_table_name,
    row_limit
  ) INTO result;
  
  RETURN COALESCE(result, '[]'::jsonb);
END;
$$;

-- Function to get staging row count
CREATE OR REPLACE FUNCTION public.get_staging_count(staging_table_name text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, csv_staging
AS $$
DECLARE
  row_count integer;
BEGIN
  EXECUTE format('SELECT COUNT(*) FROM csv_staging.%I', staging_table_name) INTO row_count;
  RETURN row_count;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.insert_into_staging TO authenticated;
GRANT EXECUTE ON FUNCTION public.truncate_staging_table TO authenticated;
GRANT EXECUTE ON FUNCTION public.commit_staging_to_production TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_staging_preview TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_staging_count TO authenticated;