-- ============================================================================
-- Add Stage 08: PRE-ORDER CLOSED to production_batches & production_updates
-- Jalankan query ini di Supabase -> SQL Editor
-- ============================================================================

ALTER TABLE public.production_batches
  DROP CONSTRAINT IF EXISTS production_batches_current_stage_check;

ALTER TABLE public.production_batches
  ADD CONSTRAINT production_batches_current_stage_check CHECK (
    current_stage IN (
      'PO OPEN',
      'PO CLOSED',
      'PREPARATION',
      'PRODUCTION',
      'FINISHING',
      'PRODUCTION COMPLETED',
      'SHIPPING / READY TO PICK UP',
      'PRE-ORDER COMPLETED'
    )
  );

ALTER TABLE public.production_updates
  DROP CONSTRAINT IF EXISTS production_updates_stage_check;

ALTER TABLE public.production_updates
  ADD CONSTRAINT production_updates_stage_check CHECK (
    stage IN (
      'PO OPEN',
      'PO CLOSED',
      'PREPARATION',
      'PRODUCTION',
      'FINISHING',
      'PRODUCTION COMPLETED',
      'SHIPPING / READY TO PICK UP',
      'PRE-ORDER COMPLETED'
    )
  );
