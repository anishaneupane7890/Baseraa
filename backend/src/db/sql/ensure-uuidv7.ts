/**
 * Ensures `uuidv7()` exists on PostgreSQL 16 and 17 (PostgreSQL 18+ provides it natively).
 */
export const ENSURE_UUIDV7_SQL = `
DO $uuidv7$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_proc WHERE proname = 'uuidv7' AND pronargs = 0
  ) THEN
    CREATE FUNCTION public.uuidv7() RETURNS uuid
    LANGUAGE plpgsql VOLATILE PARALLEL SAFE AS $fn$
    DECLARE
      ts_hex text;
      rand_uuid text;
    BEGIN
      ts_hex := lpad(to_hex((floor(extract(epoch FROM clock_timestamp()) * 1000))::bigint), 12, '0');
      rand_uuid := gen_random_uuid()::text;
      RETURN (
        substring(ts_hex FROM 1 FOR 8) || '-' ||
        substring(ts_hex FROM 9 FOR 4) || '-7' ||
        substring(rand_uuid FROM 16 FOR 3) || '-' ||
        substring(rand_uuid FROM 20 FOR 4) || '-' ||
        substring(rand_uuid FROM 25 FOR 12)
      )::uuid;
    END;
    $fn$;
  END IF;
END
$uuidv7$;
`.trim();
