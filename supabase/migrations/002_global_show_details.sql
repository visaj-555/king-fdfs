-- Global screen number + show time for all KING FDFS tickets.
-- Run once in Supabase SQL Editor (or supabase db push).

ALTER TABLE public.show
  ADD COLUMN IF NOT EXISTS screen_number text,
  ADD COLUMN IF NOT EXISTS show_time text;

CREATE OR REPLACE FUNCTION public.update_show_details(
  p_screen_number text DEFAULT NULL,
  p_show_time text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  UPDATE public.show
  SET
    screen_number = CASE
      WHEN p_screen_number IS NULL THEN screen_number
      ELSE nullif(trim(p_screen_number), '')
    END,
    show_time = CASE
      WHEN p_show_time IS NULL THEN show_time
      ELSE nullif(trim(p_show_time), '')
    END
  WHERE id = (SELECT id FROM public.show LIMIT 1);
END;
$fn$;

REVOKE ALL ON FUNCTION public.update_show_details(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_show_details(text, text) TO authenticated;

DO $fn$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.show;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$fn$;
