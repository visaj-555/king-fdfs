
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $fn$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$fn$;

DROP TRIGGER IF EXISTS trg_bookings_updated ON public.bookings;
CREATE TRIGGER trg_bookings_updated
BEFORE UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_seats_updated ON public.seats;
CREATE TRIGGER trg_seats_updated
BEFORE UPDATE ON public.seats
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE OR REPLACE FUNCTION public.allocate_seats(
  p_person_name text,
  p_seat_ids text[],
  p_contact text DEFAULT NULL,
  p_allocation_date date DEFAULT CURRENT_DATE,
  p_payment_status text DEFAULT 'Pending',
  p_celebration_package text DEFAULT '',
  p_screen_number text DEFAULT NULL,
  p_show_time text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_status text DEFAULT 'allocated'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_booking_id uuid;
  v_count int;
  v_available int;
  v_package text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  IF p_person_name IS NULL OR length(trim(p_person_name)) = 0 THEN
    RAISE EXCEPTION 'name is required';
  END IF;
  IF p_seat_ids IS NULL OR array_length(p_seat_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'select at least one seat';
  END IF;
  IF p_status NOT IN ('allocated', 'sold') THEN
    RAISE EXCEPTION 'invalid status';
  END IF;

  v_package := coalesce(nullif(trim(p_celebration_package), ''), '');
  IF v_package NOT IN ('', '400', '600') THEN
    RAISE EXCEPTION 'invalid celebration package';
  END IF;

  SELECT count(*) INTO v_count FROM unnest(p_seat_ids) AS s(id);
  IF v_count <> (SELECT count(DISTINCT id) FROM unnest(p_seat_ids) AS s(id)) THEN
    RAISE EXCEPTION 'duplicate seat ids in request';
  END IF;

  PERFORM 1 FROM public.seats WHERE id = ANY(p_seat_ids) FOR UPDATE;
  SELECT count(*) INTO v_available
  FROM public.seats
  WHERE id = ANY(p_seat_ids) AND status = 'available';

  IF v_available <> v_count THEN
    RAISE EXCEPTION 'one or more seats are not available';
  END IF;

  INSERT INTO public.bookings (
    person_name, contact, allocation_date, payment_status,
    celebration_package, screen_number, show_time, notes, created_by
  ) VALUES (
    trim(p_person_name), nullif(trim(coalesce(p_contact, '')), ''), p_allocation_date, p_payment_status,
    v_package,
    nullif(trim(coalesce(p_screen_number, '')), ''), nullif(trim(coalesce(p_show_time, '')), ''),
    nullif(trim(coalesce(p_notes, '')), ''), auth.uid()
  ) RETURNING id INTO v_booking_id;

  UPDATE public.seats
  SET status = p_status, booking_id = v_booking_id
  WHERE id = ANY(p_seat_ids);

  INSERT INTO public.booking_history (booking_id, action, actor_email, details)
  VALUES (
    v_booking_id, 'created', lower(coalesce(auth.jwt() ->> 'email', '')),
    jsonb_build_object(
      'seat_ids', to_jsonb(p_seat_ids),
      'status', p_status,
      'celebration_package', v_package
    )
  );

  RETURN v_booking_id;
END;
$fn$;

CREATE OR REPLACE FUNCTION public.update_booking(
  p_booking_id uuid,
  p_person_name text DEFAULT NULL,
  p_seat_ids text[] DEFAULT NULL,
  p_contact text DEFAULT NULL,
  p_allocation_date date DEFAULT NULL,
  p_payment_status text DEFAULT NULL,
  p_celebration_package text DEFAULT NULL,
  p_screen_number text DEFAULT NULL,
  p_show_time text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_status text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
DECLARE
  v_count int;
  v_available int;
  v_cancelled timestamptz;
  v_package text;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  SELECT cancelled_at INTO v_cancelled FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'booking not found'; END IF;
  IF v_cancelled IS NOT NULL THEN RAISE EXCEPTION 'booking cancelled'; END IF;

  IF p_celebration_package IS NOT NULL THEN
    v_package := coalesce(nullif(trim(p_celebration_package), ''), '');
    IF v_package NOT IN ('', '400', '600') THEN
      RAISE EXCEPTION 'invalid celebration package';
    END IF;
  END IF;

  IF p_seat_ids IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM unnest(p_seat_ids) AS s(id);
    IF v_count = 0 THEN RAISE EXCEPTION 'select at least one seat'; END IF;
    IF v_count <> (SELECT count(DISTINCT id) FROM unnest(p_seat_ids) AS s(id)) THEN
      RAISE EXCEPTION 'duplicate seat ids in request';
    END IF;

    UPDATE public.seats
    SET status = 'available', booking_id = NULL
    WHERE booking_id = p_booking_id;

    PERFORM 1 FROM public.seats WHERE id = ANY(p_seat_ids) FOR UPDATE;
    SELECT count(*) INTO v_available
    FROM public.seats
    WHERE id = ANY(p_seat_ids) AND status = 'available';
    IF v_available <> v_count THEN
      RAISE EXCEPTION 'one or more seats are not available';
    END IF;

    UPDATE public.seats
    SET status = coalesce(p_status, 'allocated'), booking_id = p_booking_id
    WHERE id = ANY(p_seat_ids);
  ELSIF p_status IS NOT NULL THEN
    UPDATE public.seats SET status = p_status WHERE booking_id = p_booking_id;
  END IF;

  UPDATE public.bookings SET
    person_name = coalesce(nullif(trim(coalesce(p_person_name, '')), ''), person_name),
    contact = CASE WHEN p_contact IS NULL THEN contact ELSE nullif(trim(p_contact), '') END,
    allocation_date = coalesce(p_allocation_date, allocation_date),
    payment_status = coalesce(p_payment_status, payment_status),
    celebration_package = coalesce(v_package, celebration_package),
    screen_number = CASE WHEN p_screen_number IS NULL THEN screen_number ELSE nullif(trim(p_screen_number), '') END,
    show_time = CASE WHEN p_show_time IS NULL THEN show_time ELSE nullif(trim(p_show_time), '') END,
    notes = CASE WHEN p_notes IS NULL THEN notes ELSE nullif(trim(p_notes), '') END
  WHERE id = p_booking_id;

  INSERT INTO public.booking_history (booking_id, action, actor_email, details)
  VALUES (
    p_booking_id, 'updated', lower(coalesce(auth.jwt() ->> 'email', '')),
    jsonb_build_object(
      'seat_ids', to_jsonb(p_seat_ids),
      'status', p_status,
      'celebration_package', v_package
    )
  );
END;
$fn$;

CREATE OR REPLACE FUNCTION public.mark_booking_sold(p_booking_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.bookings WHERE id = p_booking_id AND cancelled_at IS NULL) THEN
    RAISE EXCEPTION 'booking not found';
  END IF;
  UPDATE public.seats SET status = 'sold' WHERE booking_id = p_booking_id;
  UPDATE public.bookings SET updated_at = now() WHERE id = p_booking_id;
  INSERT INTO public.booking_history (booking_id, action, actor_email)
  VALUES (p_booking_id, 'sold', lower(coalesce(auth.jwt() ->> 'email', '')));
END;
$fn$;

CREATE OR REPLACE FUNCTION public.cancel_booking(p_booking_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $fn$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.bookings WHERE id = p_booking_id AND cancelled_at IS NULL) THEN
    RAISE EXCEPTION 'booking not found';
  END IF;
  UPDATE public.seats
  SET status = 'available', booking_id = NULL
  WHERE booking_id = p_booking_id;
  UPDATE public.bookings SET cancelled_at = now() WHERE id = p_booking_id;
  INSERT INTO public.booking_history (booking_id, action, actor_email)
  VALUES (p_booking_id, 'cancelled', lower(coalesce(auth.jwt() ->> 'email', '')));
END;
$fn$;

REVOKE ALL ON FUNCTION public.allocate_seats(text, text[], text, date, text, text, text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_booking(uuid, text, text[], text, date, text, text, text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.mark_booking_sold(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancel_booking(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.allocate_seats(text, text[], text, date, text, text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_booking(uuid, text, text[], text, date, text, text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_booking_sold(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancel_booking(uuid) TO authenticated;

ALTER TABLE public.admin_allowlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.show ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS admin_allowlist_select ON public.admin_allowlist;
CREATE POLICY admin_allowlist_select ON public.admin_allowlist
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS show_select ON public.show;
CREATE POLICY show_select ON public.show
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS seats_select ON public.seats;
CREATE POLICY seats_select ON public.seats
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS bookings_select ON public.bookings;
CREATE POLICY bookings_select ON public.bookings
  FOR SELECT TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS booking_history_select ON public.booking_history;
CREATE POLICY booking_history_select ON public.booking_history
  FOR SELECT TO authenticated USING (public.is_admin());

REVOKE INSERT, UPDATE, DELETE ON public.seats FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.bookings FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.booking_history FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.admin_allowlist FROM authenticated, anon;
REVOKE INSERT, UPDATE, DELETE ON public.show FROM authenticated, anon;
GRANT SELECT ON public.seats, public.bookings, public.booking_history, public.show, public.admin_allowlist TO authenticated;

DO $fn$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.seats;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$fn$;

DO $fn$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.bookings;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$fn$;

-- If this migration was already run in SQL Editor, mark it applied instead of re-running:
--   supabase migration repair --status applied 001
-- Or in SQL:
--   INSERT INTO supabase_migrations.schema_migrations (version)
--   VALUES ('001') ON CONFLICT DO NOTHING;

-- MANUAL SETUP:
-- 1) Auth: disable public sign-ups; create exactly 2 users (you + Mizan).
-- 2) Allowlist emails:
--    INSERT INTO public.admin_allowlist (email) VALUES ('you@example.com');
--    INSERT INTO public.admin_allowlist (email) VALUES ('mizan@example.com');
