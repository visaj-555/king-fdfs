-- Event checklist tasks + notes — shared between both admins via Supabase.
-- Idempotent. Applied automatically by CI (`supabase db push`) on push to main.

CREATE TABLE IF NOT EXISTS public.event_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL DEFAULT '',
  description text NULL,
  assigned_to text NULL,
  priority text NOT NULL DEFAULT 'Medium'
    CHECK (priority IN ('Low', 'Medium', 'High')),
  status text NOT NULL DEFAULT 'Todo'
    CHECK (status IN ('Todo', 'In Progress', 'Done')),
  due_date date NULL,
  notes text NULL,
  created_by uuid NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS event_tasks_status_idx ON public.event_tasks (status);
CREATE INDEX IF NOT EXISTS event_tasks_updated_at_idx ON public.event_tasks (updated_at DESC);

CREATE TABLE IF NOT EXISTS public.event_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  created_by uuid NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS event_notes_updated_at_idx ON public.event_notes (updated_at DESC);

ALTER TABLE public.event_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS event_tasks_select ON public.event_tasks;
CREATE POLICY event_tasks_select ON public.event_tasks
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS event_tasks_insert ON public.event_tasks;
CREATE POLICY event_tasks_insert ON public.event_tasks
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS event_tasks_update ON public.event_tasks;
CREATE POLICY event_tasks_update ON public.event_tasks
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS event_tasks_delete ON public.event_tasks;
CREATE POLICY event_tasks_delete ON public.event_tasks
  FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS event_notes_select ON public.event_notes;
CREATE POLICY event_notes_select ON public.event_notes
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS event_notes_insert ON public.event_notes;
CREATE POLICY event_notes_insert ON public.event_notes
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS event_notes_update ON public.event_notes;
CREATE POLICY event_notes_update ON public.event_notes
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS event_notes_delete ON public.event_notes;
CREATE POLICY event_notes_delete ON public.event_notes
  FOR DELETE TO authenticated USING (public.is_admin());

GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_tasks TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_notes TO authenticated;

DO $fn$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.event_tasks;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$fn$;

DO $fn$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.event_notes;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$fn$;
