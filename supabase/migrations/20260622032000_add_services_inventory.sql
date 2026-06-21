-- Add new types to enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'inventory_type' AND e.enumlabel = 'service') THEN
    ALTER TYPE public.inventory_type ADD VALUE 'service';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'inventory_type' AND e.enumlabel = 'test') THEN
    ALTER TYPE public.inventory_type ADD VALUE 'test';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_enum e ON t.oid = e.enumtypid JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = 'inventory_type' AND e.enumlabel = 'fee') THEN
    ALTER TYPE public.inventory_type ADD VALUE 'fee';
  END IF;
END
$$;
